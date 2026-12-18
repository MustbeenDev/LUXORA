import mongoose from 'mongoose';
import MarketplaceSettings, { MARKETPLACE_DEFAULTS } from '../models/MarketplaceSettings.js';
import User from '../models/User.js';

export const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const sameId = (a, b) => Boolean(a && b && String(a) === String(b));

export const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function getMarketplaceSettings() {
  const saved = await MarketplaceSettings.findById('marketplace').lean();
  return { ...MARKETPLACE_DEFAULTS, ...(saved || {}) };
}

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

export async function getSuspendedSellerIds() {
  return User.find({ role: { $in: ['seller', 'admin'] }, accountStatus: 'suspended' }).distinct('_id');
}

export function commissionFor(subtotal, rate) {
  const commissionRate = Math.min(50, Math.max(0, Number(rate) || 0));
  const commissionAmount = roundMoney((Number(subtotal) * commissionRate) / 100);
  return {
    commissionRate,
    commissionAmount,
    sellerEarnings: roundMoney(Number(subtotal) - commissionAmount),
  };
}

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

export function deriveParentStatusFromSellers(order) {
  const sellerOrders = order.sellerOrders || [];
  if (!sellerOrders.length) return null;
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
