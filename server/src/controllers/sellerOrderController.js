/**
 * Store Owner (Seller Portal) — dashboard, own orders, order status, earnings and
 * store profile. Every query is scoped to the signed-in Store Owner (req.user._id),
 * so one Store Owner can never read or change another Store Owner's data.
 */
import mongoose from 'mongoose';
import { queueEmail } from '../emails/mailer.js';
import { orderUpdateEmail } from '../emails/templates.js';
import Order from '../models/Order.js';
import SellerListing from '../models/SellerListing.js';
import SellerPayout from '../models/SellerPayout.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { normalizeOrderNumber } from '../utils/orderAccess.js';
import { isEmail, isPhone, text } from '../utils/validate.js';
import {
  deriveParentStatusFromSellers,
  escapeRegex,
  sameId,
} from '../services/marketplaceService.js';
import { getSellerEarnings } from '../services/sellerEarningsService.js';

const LOW_STOCK = 5;

/** What a Store Owner may move their own sub-order to, from each status. */
const SELLER_STATUS_FLOW = {
  pending: ['processing', 'shipped'],
  unpaid: ['processing', 'shipped'],
  processing: ['shipped'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
};

const SELLER_STATUSES = ['pending', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

const sellerObjectId = (req) => new mongoose.Types.ObjectId(String(req.user._id));

function stripItems(items = []) {
  return items.map((item) => {
    const safe = item?.toObject ? item.toObject() : { ...item };
    delete safe.costPrice;
    return safe;
  });
}

function safeSellerOrder(sellerOrder) {
  const plain = sellerOrder?.toObject ? sellerOrder.toObject() : { ...sellerOrder };
  delete plain._id;
  plain.items = stripItems(plain.items || []);
  return plain;
}

function toSellerRow(order, sellerId) {
  const sellerOrder = (order.sellerOrders || []).find((item) => sameId(item.sellerId, sellerId));
  if (!sellerOrder) return null;

  return {
    orderNumber: order.id,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    orderStatus: order.status,
    orderPaymentStatus: order.paymentStatus,
    // Needed to fulfil the order (Store Owners ship their own items).
    contact: order.contact,
    shippingAddress: order.shippingAddress,
    delivery: order.delivery,
    payment: { id: order.payment?.id, label: order.payment?.label },
    customerName: [order.shippingAddress?.firstName, order.shippingAddress?.lastName].filter(Boolean).join(' '),
    sellerOrder: safeSellerOrder(sellerOrder),
  };
}

/** GET /api/seller/dashboard */
export async function getMySellerDashboard(req, res) {
  const sellerId = sellerObjectId(req);

  const [listingCounts, lowStock, orders, earnings] = await Promise.all([
    SellerListing.aggregate([
      { $match: { seller: sellerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    SellerListing.countDocuments({ seller: sellerId, stockQuantity: { $lte: LOW_STOCK } }),
    Order.find({ 'sellerOrders.sellerId': sellerId, demo: { $ne: true } })
      .select('id status paymentStatus sellerOrders createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    getSellerEarnings(sellerId),
  ]);

  const listings = Object.fromEntries(listingCounts.map((row) => [row._id, row.count]));
  const statusCounts = Object.fromEntries(SELLER_STATUSES.map((status) => [status, 0]));

  const sellerOrders = orders
    .map((order) => ({ order, sub: (order.sellerOrders || []).find((so) => sameId(so.sellerId, sellerId)) }))
    .filter(({ sub }) => sub);

  for (const { order, sub } of sellerOrders) {
    const status = order.status === 'cancelled' ? 'cancelled' : sub.status === 'unpaid' ? 'pending' : sub.status;
    if (status in statusCounts) statusCounts[status] += 1;
  }

  const revenue = sellerOrders
    .filter(({ order }) => order.paymentStatus !== 'refunded')
    .reduce((sum, { sub }) => sum + Number(sub.amountPaid || 0), 0);

  res.json({
    summary: {
      activeListings: listings.active || 0,
      pendingListings: listings.pending || 0,
      rejectedListings: listings.rejected || 0,
      inactiveListings: listings.inactive || 0,
      totalListings: Object.values(listings).reduce((a, b) => a + b, 0),
      lowStockListings: lowStock,
      totalOrders: sellerOrders.length,
      pendingOrders: statusCounts.pending + statusCounts.processing,
      shippedOrders: statusCounts.shipped + statusCounts.out_for_delivery,
      deliveredOrders: statusCounts.delivered,
      cancelledOrders: statusCounts.cancelled,
      revenue: Math.round(revenue * 100) / 100,
      totalSales: earnings.grossSales,
      commission: earnings.commission,
      clearedEarnings: earnings.clearedEarnings,
      pendingEarnings: earnings.pendingEarnings,
      paidOut: earnings.paidOut,
      balance: earnings.balance,
    },
    statusCounts,
    recentOrders: sellerOrders.slice(0, 5).map(({ order, sub }) => ({
      orderNumber: order.id,
      sellerOrderNumber: sub.sellerOrderNumber,
      status: sub.status,
      orderStatus: order.status,
      paymentStatus: sub.paymentStatus,
      itemCount: (sub.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0),
      total: sub.totals?.total || 0,
      createdAt: order.createdAt,
    })),
  });
}

/** GET /api/seller/orders?status=&search=&from=&to=&page=&limit= */
export async function getMySellerOrders(req, res) {
  const sellerId = sellerObjectId(req);
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));

  const sellerMatch = { sellerId };
  if (SELLER_STATUSES.includes(req.query.status)) sellerMatch.status = req.query.status;

  const filter = {
    demo: { $ne: true },
    sellerOrders: { $elemMatch: sellerMatch },
  };

  if (req.query.status === 'cancelled') {
    delete filter.sellerOrders.$elemMatch.status;
    filter.$or = [{ status: 'cancelled' }, { sellerOrders: { $elemMatch: { sellerId, status: 'cancelled' } } }];
  }

  const from = req.query.from ? new Date(req.query.from) : null;
  const to = req.query.to ? new Date(req.query.to) : null;
  if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
    throw new ApiError(400, 'Please choose valid dates.');
  }
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const search = text(req.query.search).slice(0, 60);
  if (search) {
    const term = escapeRegex(search);
    const searchOr = [
      { id: { $regex: term, $options: 'i' } },
      { 'shippingAddress.firstName': { $regex: term, $options: 'i' } },
      { 'shippingAddress.lastName': { $regex: term, $options: 'i' } },
      { 'items.name': { $regex: term, $options: 'i' } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select('id status paymentStatus contact shippingAddress delivery payment sellerOrders createdAt updatedAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    orders: orders.map((order) => toSellerRow(order, sellerId)).filter(Boolean),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

/** GET /api/seller/orders/:orderNumber */
export async function getMySellerOrder(req, res) {
  const sellerId = sellerObjectId(req);
  const order = await Order.findOne({
    id: normalizeOrderNumber(req.params.orderNumber),
    'sellerOrders.sellerId': sellerId,
    demo: { $ne: true },
  }).lean();

  // Same answer for "doesn't exist" and "belongs to another store".
  if (!order) throw new ApiError(404, 'Order not found.');

  res.json({ order: toSellerRow(order, sellerId) });
}

/**
 * PATCH /api/seller/orders/:orderNumber/status  { status, note?, sellerOrderNumber? }
 * A Store Owner moves only their own sub-order forward. Cancellation, refunds and the
 * final customer delivery/payment are handled by the platform admin.
 */
export async function updateMySellerOrderStatus(req, res) {
  const sellerId = sellerObjectId(req);
  const status = text(req.body.status);
  const note = text(req.body.note).slice(0, 300);

  const order = await Order.findOne({
    id: normalizeOrderNumber(req.params.orderNumber),
    'sellerOrders.sellerId': sellerId,
    demo: { $ne: true },
  }).select('+accessKey');

  if (!order) throw new ApiError(404, 'Order not found.');

  const sellerOrder = (order.sellerOrders || []).find(
    (item) =>
      sameId(item.sellerId, sellerId) &&
      (!req.body.sellerOrderNumber || item.sellerOrderNumber === req.body.sellerOrderNumber),
  );

  if (!sellerOrder) throw new ApiError(404, 'Seller order not found.');

  if (status === 'cancelled') {
    throw new ApiError(403, 'Only LUXORA administration can cancel a customer order.');
  }

  if (order.status === 'cancelled' || sellerOrder.status === 'cancelled') {
    throw new ApiError(400, 'This order was cancelled.');
  }

  if (order.status === 'pending_payment') {
    throw new ApiError(400, 'This order is still waiting for the customer’s payment.');
  }

  if (order.paymentStatus === 'refunded') {
    throw new ApiError(400, 'This order was refunded.');
  }

  const allowed = SELLER_STATUS_FLOW[sellerOrder.status] || [];

  if (!allowed.includes(status)) {
    throw new ApiError(
      400,
      allowed.length
        ? `You can move this order from “${sellerOrder.status.replaceAll('_', ' ')}” to: ${allowed.map((s) => s.replaceAll('_', ' ')).join(', ')}.`
        : 'This order can’t be updated any further.',
      { status: 'Invalid status change.' },
    );
  }

  const now = new Date();
  sellerOrder.status = status;
  sellerOrder.history.push({ status, at: now, note });

  // When every Store Owner has shipped, the customer order follows.
  const parentStatus = deriveParentStatusFromSellers(order);
  if (parentStatus) {
    order.status = parentStatus;
    order.history.push({ status: parentStatus, at: now, note: 'Updated by the seller(s)' });
  }

  order.updatedAt = now;
  await order.save();

  if (parentStatus && !order.demo && req.body.notify !== false) {
    queueEmail(orderUpdateEmail(order, order.accessKey, parentStatus));
  }

  res.json({
    message: `Order ${sellerOrder.sellerOrderNumber} marked as ${status.replaceAll('_', ' ')}.`,
    order: toSellerRow(order.toObject(), sellerId),
  });
}

/** GET /api/seller/earnings — earnings summary, payouts and per-order settlement lines. */
export async function getMyEarnings(req, res) {
  const sellerId = sellerObjectId(req);

  const [summary, payouts, orders] = await Promise.all([
    getSellerEarnings(sellerId),
    SellerPayout.find({ seller: sellerId }).sort({ paidAt: -1 }).limit(100).lean(),
    Order.find({ 'sellerOrders.sellerId': sellerId, demo: { $ne: true } })
      .select('id status paymentStatus sellerOrders createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
  ]);

  const lines = orders
    .map((order) => {
      const sub = (order.sellerOrders || []).find((so) => sameId(so.sellerId, sellerId));
      if (!sub) return null;
      const settled = order.status === 'delivered' && order.paymentStatus === 'paid';
      const voided = order.status === 'cancelled' || order.paymentStatus === 'refunded';
      return {
        orderNumber: order.id,
        sellerOrderNumber: sub.sellerOrderNumber,
        createdAt: order.createdAt,
        subtotal: sub.totals?.total || 0,
        commissionRate: sub.commissionRate || 0,
        commissionAmount: sub.commissionAmount || 0,
        sellerEarnings: sub.sellerEarnings ?? sub.totals?.total ?? 0,
        orderStatus: order.status,
        paymentStatus: order.paymentStatus,
        settlement: voided ? 'void' : settled ? 'cleared' : 'pending',
      };
    })
    .filter(Boolean);

  res.json({
    summary,
    payouts: payouts.map(({ _id, __v, createdBy, ...payout }) => ({ id: String(_id), ...payout })),
    lines,
  });
}

const STORE_LIMITS = {
  name: 80,
  description: 500,
  businessEmail: 254,
  businessPhone: 30,
  address: 200,
  city: 80,
  country: 80,
  taxId: 80,
};

/** GET /api/seller/store-profile */
export async function getMyStoreProfile(req, res) {
  const user = await User.findById(req.user._id).select('firstName lastName email phone store accountStatus').lean();
  res.json({
    store: user.store || {},
    owner: { firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone },
    accountStatus: user.accountStatus || 'active',
  });
}

/** PUT /api/seller/store-profile */
export async function updateMyStoreProfile(req, res) {
  const store = Object.fromEntries(Object.keys(STORE_LIMITS).map((key) => [key, text(req.body?.[key])]));
  store.businessEmail = store.businessEmail.toLowerCase();

  const errors = {};
  if (store.name.length < 2) errors.name = 'Please enter your store name (at least 2 characters).';
  for (const [key, max] of Object.entries(STORE_LIMITS)) {
    if (!errors[key] && store[key].length > max) errors[key] = `Please use ${max} characters or fewer.`;
  }
  if (store.businessEmail && !isEmail(store.businessEmail)) errors.businessEmail = 'Please enter a valid email address.';
  if (store.businessPhone && !isPhone(store.businessPhone)) errors.businessPhone = 'Please enter a valid phone number.';

  if (Object.keys(errors).length) {
    throw new ApiError(400, Object.values(errors)[0], errors);
  }

  // Store names must be unique so customers can tell stores apart.
  const taken = await User.exists({
    _id: { $ne: req.user._id },
    role: { $in: ['seller', 'admin'] },
    'store.name': { $regex: `^${escapeRegex(store.name)}$`, $options: 'i' },
  });
  if (taken) {
    throw new ApiError(409, 'Another store already uses this name.', { name: 'Another store already uses this name.' });
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: { store } }, { new: true, runValidators: true })
    .select('store')
    .lean();

  res.json({ store: user.store, message: 'Store profile saved.' });
}
