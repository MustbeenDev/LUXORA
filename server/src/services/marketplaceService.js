/**
 * Shared marketplace helpers: settings, seller names, commission and keeping each
 * Store Owner's sub-order (order.sellerOrders[]) in step with the parent order.
 */
import mongoose from 'mongoose';
import MarketplaceSettings, { MARKETPLACE_DEFAULTS } from '../models/MarketplaceSettings.js';
import User from '../models/User.js';

export const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const sameId = (a, b) => Boolean(a && b && String(a) === String(b));

/** Escapes user text so it can be used safely inside a $regex. */
export const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function getMarketplaceSettings() {
  const saved = await MarketplaceSettings.findById('marketplace').lean();
  return { ...MARKETPLACE_DEFAULTS, ...(saved || {}) };
}

/** Display name for a Store Owner: store name first, then personal name. */
export function sellerDisplayName(seller) {
  if (!seller) return 'Marketplace Seller';
  const fullName = [seller.firstName, seller.lastName].filter(Boolean).join(' ');
  return seller.store?.name || seller.storeName || seller.companyName || fullName || 'Marketplace Seller';
}

export async function getSellerNames(sellerIds = []) {
  const ids = [...new Set(sellerIds.filter(Boolean).map(String))];
  if (!ids.length) return new Map();
  const sellers = await User.find({ _id: { $in: ids } }).select('firstName lastName store').lean();
  return new Map(sellers.map((seller) => [String(seller._id), sellerDisplayName(seller)]));
}

/** Ids of suspended Store Owners (their listings are hidden and can't be bought). */
export async function getSuspendedSellerIds() {
  return User.find({ role: { $in: ['seller', 'admin'] }, accountStatus: 'suspended' }).distinct('_id');
}

/** Commission figures for one seller sub-order subtotal. */
export function commissionFor(subtotal, rate) {
  const commissionRate = Math.min(50, Math.max(0, Number(rate) || 0));
  const commissionAmount = roundMoney((Number(subtotal) * commissionRate) / 100);
  return {
    commissionRate,
    commissionAmount,
    sellerEarnings: roundMoney(Number(subtotal) - commissionAmount),
  };
}

/** Groups priced order items into one sub-order per Store Owner. */
export async function buildSellerOrders(items, parentOrderId, commissionRate = 0) {
  const groups = new Map();
  const sellerNames = await getSellerNames((items || []).map((item) => item.sellerId));

  for (const item of items || []) {
    if (!item.sellerId) continue;
    const sellerId = String(item.sellerId);
    const sellerName = sellerNames.get(sellerId) || 'Marketplace Seller';
    item.sellerName = sellerName;
    if (!groups.has(sellerId)) groups.set(sellerId, { sellerName, items: [] });
    groups.get(sellerId).items.push(item);
  }

  let index = 0;
  const now = new Date();

  return [...groups.entries()].map(([sellerId, group]) => {
    index += 1;
    const subtotal = roundMoney(
      group.items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
    );

    return {
      sellerId: new mongoose.Types.ObjectId(sellerId),
      sellerName: group.sellerName,
      sellerOrderNumber: `${parentOrderId}-S${String(index).padStart(2, '0')}`,
      items: group.items,
      totals: { subtotal, discount: 0, shipping: 0, total: subtotal },
      status: 'pending',
      paymentStatus: 'unpaid',
      amountPaid: 0,
      balanceDue: subtotal,
      ...commissionFor(subtotal, commissionRate),
      history: [{ status: 'pending', at: now, note: 'Seller order created' }],
    };
  });
}

/**
 * Mirrors the parent order's payment onto every seller sub-order.
 * A partial customer payment is shared out in proportion to each sub-order total.
 * Mutates the (mongoose) order document; the caller saves it.
 */
export function syncSellerOrderPayments(order) {
  const sellerOrders = order.sellerOrders || [];
  if (!sellerOrders.length) return;

  const orderTotal = Number(order.totals?.total || 0);
  const paidShare = orderTotal > 0 ? Math.min(1, Number(order.amountPaid || 0) / orderTotal) : 0;

  for (const sellerOrder of sellerOrders) {
    const total = Number(sellerOrder.totals?.total || 0);

    if (order.paymentStatus === 'refunded') {
      sellerOrder.paymentStatus = 'refunded';
      sellerOrder.balanceDue = 0;
      continue;
    }

    if (order.paymentStatus === 'paid') {
      sellerOrder.paymentStatus = 'paid';
      sellerOrder.amountPaid = total;
      sellerOrder.balanceDue = 0;
      continue;
    }

    const amountPaid = roundMoney(total * paidShare);
    sellerOrder.amountPaid = amountPaid;
    sellerOrder.balanceDue = roundMoney(Math.max(0, total - amountPaid));
    sellerOrder.paymentStatus = amountPaid > 0 ? 'partial' : 'unpaid';
  }
}

const STATUS_ORDER = ['pending', 'pending_payment', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

/**
 * When an admin moves the whole order forward (or cancels it), sub-orders that are
 * behind follow, so each Store Owner sees the same outcome.
 */
export function applyParentStatusToSellerOrders(order, status, note = '') {
  const now = new Date();

  for (const sellerOrder of order.sellerOrders || []) {
    if (sellerOrder.status === status) continue;
    if (sellerOrder.status === 'cancelled') continue;

    const behind =
      status === 'cancelled' ||
      STATUS_ORDER.indexOf(sellerOrder.status) < STATUS_ORDER.indexOf(status);

    if (!behind) continue;

    sellerOrder.status = status;
    sellerOrder.history.push({ status, at: now, note: note || 'Updated with the customer order' });
  }
}

/**
 * When every Store Owner has moved their sub-order forward, the customer order follows
 * (processing → shipped → out_for_delivery). Delivery and cancellation stay with the
 * platform admin, because they settle payment, accounting and stock.
 * Returns the new parent status, or null when it doesn't change.
 */
export function deriveParentStatusFromSellers(order) {
  const sellerOrders = order.sellerOrders || [];
  if (!sellerOrders.length) return null;
  // Orders with platform-owned items are moved on by the platform admin.
  if ((order.items || []).some((item) => !item.sellerId)) return null;

  const active = sellerOrders.filter((sellerOrder) => sellerOrder.status !== 'cancelled');
  if (!active.length) return null;

  const minIndex = Math.min(...active.map((sellerOrder) => STATUS_ORDER.indexOf(sellerOrder.status)));
  const candidate = STATUS_ORDER[minIndex];

  if (!['shipped', 'out_for_delivery'].includes(candidate)) return null;
  if (STATUS_ORDER.indexOf(order.status) >= STATUS_ORDER.indexOf(candidate)) return null;
  if (order.status === 'pending_payment' || order.status === 'cancelled') return null;

  return candidate;
}
