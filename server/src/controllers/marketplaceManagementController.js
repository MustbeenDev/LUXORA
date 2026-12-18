/**
 * Platform admin: Store Owners, payouts and marketplace settings.
 *
 *   GET   /api/admin/store-owners
 *   GET   /api/admin/store-owners/:id
 *   PATCH /api/admin/store-owners/:id/status       { status: 'active' | 'suspended', reason? }
 *   POST  /api/admin/store-owners/:id/payouts      { amount, method, reference?, note?, paidAt? }
 *   GET   /api/admin/marketplace-settings
 *   PUT   /api/admin/marketplace-settings
 */
import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import MarketplaceSettings from '../models/MarketplaceSettings.js';
import Order from '../models/Order.js';
import SellerListing from '../models/SellerListing.js';
import SellerPayout from '../models/SellerPayout.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { text } from '../utils/validate.js';
import { recordSellerPayoutAccounting } from '../services/accountingService.js';
import {
  escapeRegex,
  getMarketplaceSettings,
  roundMoney,
  sameId,
  sellerDisplayName,
} from '../services/marketplaceService.js';
import { getSellerEarnings } from '../services/sellerEarningsService.js';

async function findStoreOwner(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Store Owner not found.');
  const user = await User.findOne({ _id: id, role: 'seller' });
  if (!user) throw new ApiError(404, 'Store Owner not found.');
  return user;
}

function ownerView(user) {
  return {
    id: String(user._id),
    storeName: sellerDisplayName(user),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    store: user.store || {},
    accountStatus: user.accountStatus || 'active',
    suspendedReason: user.suspendedReason || '',
    createdAt: user.createdAt,
  };
}

/** GET /api/admin/store-owners?status=&search= */
export async function listStoreOwners(req, res) {
  const filter = { role: 'seller' };
  if (['active', 'suspended'].includes(req.query.status)) {
    filter.accountStatus = req.query.status === 'active' ? { $ne: 'suspended' } : 'suspended';
  }
  if (text(req.query.search)) {
    const term = escapeRegex(text(req.query.search).slice(0, 60));
    filter.$or = [
      { firstName: { $regex: term, $options: 'i' } },
      { lastName: { $regex: term, $options: 'i' } },
      { email: { $regex: term, $options: 'i' } },
      { 'store.name': { $regex: term, $options: 'i' } },
    ];
  }

  const sellers = await User.find(filter).sort({ createdAt: -1 }).lean();
  const ids = sellers.map((seller) => seller._id);

  const [listingRows, orders, payouts] = await Promise.all([
    SellerListing.aggregate([
      { $match: { seller: { $in: ids } } },
      { $group: { _id: { seller: '$seller', status: '$status' }, n: { $sum: 1 } } },
    ]),
    Order.find({ 'sellerOrders.sellerId': { $in: ids }, demo: { $ne: true } })
      .select('status paymentStatus sellerOrders')
      .lean(),
    SellerPayout.aggregate([
      { $match: { seller: { $in: ids } } },
      { $group: { _id: '$seller', total: { $sum: '$amount' } } },
    ]),
  ]);

  const stats = new Map(ids.map((id) => [String(id), {
    listings: { active: 0, pending: 0, inactive: 0, rejected: 0 },
    orders: 0,
    grossSales: 0,
    clearedEarnings: 0,
    paidOut: 0,
  }]));

  for (const row of listingRows) {
    const entry = stats.get(String(row._id.seller));
    if (entry) entry.listings[row._id.status] = row.n;
  }

  for (const order of orders) {
    for (const sub of order.sellerOrders || []) {
      const entry = stats.get(String(sub.sellerId));
      if (!entry) continue;
      entry.orders += 1;
      if (order.status === 'cancelled' || order.paymentStatus === 'refunded') continue;
      entry.grossSales += Number(sub.totals?.total || 0);
      if (order.status === 'delivered' && order.paymentStatus === 'paid') {
        entry.clearedEarnings += Number(sub.sellerEarnings ?? sub.totals?.total ?? 0);
      }
    }
  }

  for (const row of payouts) {
    const entry = stats.get(String(row._id));
    if (entry) entry.paidOut = row.total;
  }

  res.json({
    storeOwners: sellers.map((seller) => {
      const entry = stats.get(String(seller._id));
      return {
        ...ownerView(seller),
        listings: entry.listings,
        orders: entry.orders,
        grossSales: roundMoney(entry.grossSales),
        clearedEarnings: roundMoney(entry.clearedEarnings),
        paidOut: roundMoney(entry.paidOut),
        balance: roundMoney(entry.clearedEarnings - entry.paidOut),
      };
    }),
  });
}

/** GET /api/admin/store-owners/:id */
export async function getStoreOwner(req, res) {
  const user = await findStoreOwner(req.params.id);

  const [earnings, listings, orders, payouts] = await Promise.all([
    getSellerEarnings(user._id),
    SellerListing.find({ seller: user._id }).populate('product', 'id name image').sort({ updatedAt: -1 }).limit(100).lean(),
    Order.find({ 'sellerOrders.sellerId': user._id, demo: { $ne: true } })
      .select('id status paymentStatus sellerOrders createdAt')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    SellerPayout.find({ seller: user._id }).sort({ paidAt: -1 }).limit(100).lean(),
  ]);

  res.json({
    storeOwner: ownerView(user),
    earnings,
    listings: listings.map((listing) => ({
      id: String(listing._id),
      product: listing.product ? { id: listing.product.id, name: listing.product.name, image: listing.product.image } : null,
      price: listing.price,
      stockQuantity: listing.stockQuantity,
      status: listing.status,
      sellerSKU: listing.sellerSKU,
    })),
    orders: orders.map((order) => {
      const sub = (order.sellerOrders || []).find((so) => sameId(so.sellerId, user._id));
      return {
        orderNumber: order.id,
        sellerOrderNumber: sub?.sellerOrderNumber,
        createdAt: order.createdAt,
        orderStatus: order.status,
        sellerStatus: sub?.status,
        paymentStatus: order.paymentStatus,
        total: sub?.totals?.total || 0,
        commissionAmount: sub?.commissionAmount || 0,
        sellerEarnings: sub?.sellerEarnings ?? sub?.totals?.total ?? 0,
      };
    }),
    payouts: payouts.map(({ _id, __v, ...payout }) => ({ id: String(_id), ...payout })),
  });
}

/** PATCH /api/admin/store-owners/:id/status */
export async function updateStoreOwnerStatus(req, res) {
  const user = await findStoreOwner(req.params.id);
  const status = req.body.status;
  const reason = text(req.body.reason).slice(0, 300);

  if (!['active', 'suspended'].includes(status)) throw new ApiError(400, 'Status must be active or suspended.');
  if (status === 'suspended' && !reason) {
    throw new ApiError(400, 'Please enter a reason for the suspension.', { reason: 'Please enter a reason.' });
  }

  user.accountStatus = status;
  user.suspendedReason = status === 'suspended' ? reason : '';
  await user.save();

  res.json({
    storeOwner: ownerView(user),
    message: status === 'suspended'
      ? 'Store suspended. Its listings are hidden from the shop and the owner can’t sign in.'
      : 'Store re-activated.',
  });
}

/** POST /api/admin/store-owners/:id/payouts */
export async function createStoreOwnerPayout(req, res) {
  const user = await findStoreOwner(req.params.id);
  const amount = roundMoney(Number(req.body.amount));
  const method = text(req.body.method) || 'bank';
  const reference = text(req.body.reference).slice(0, 100);
  const note = text(req.body.note).slice(0, 500);
  const paidAt = req.body.paidAt ? new Date(req.body.paidAt) : new Date();

  if (!Number.isFinite(amount) || amount <= 0) throw new ApiError(400, 'Enter a payout amount greater than 0.', { amount: 'Invalid amount.' });
  if (!['bank', 'cash', 'transfer'].includes(method)) throw new ApiError(400, 'Choose bank, cash or transfer.');
  if (Number.isNaN(paidAt.getTime())) throw new ApiError(400, 'Enter a valid payment date.');

  const earnings = await getSellerEarnings(user._id);
  if (amount > earnings.balance + 0.001) {
    throw new ApiError(
      400,
      `The payout is more than the Store Owner’s cleared balance (${earnings.balance.toFixed(2)}). Only delivered and paid orders can be paid out.`,
      { amount: 'More than the cleared balance.' },
    );
  }

  const payout = await SellerPayout.create({
    payoutNumber: `PAY-${Date.now().toString(36).toUpperCase()}-${randomInt(100, 1000)}`,
    seller: user._id,
    amount,
    method,
    reference,
    note,
    paidAt,
    createdBy: req.user._id,
  });

  let accounting = 'recorded';
  try {
    await recordSellerPayoutAccounting({ payout, createdBy: req.user._id });
  } catch (error) {
    // The chart of accounts may not be set up yet; the payout itself is still recorded.
    accounting = `not recorded: ${error.message}`;
  }

  res.status(201).json({
    payout,
    accounting,
    earnings: await getSellerEarnings(user._id),
    message: `Payout of ${amount.toFixed(2)} recorded for ${sellerDisplayName(user)}.`,
  });
}

/** GET /api/admin/marketplace-settings */
export async function getMarketplaceSettingsAdmin(_req, res) {
  res.json({ settings: await getMarketplaceSettings() });
}

/** PUT /api/admin/marketplace-settings */
export async function saveMarketplaceSettings(req, res) {
  const commissionRate = Number(req.body.commissionRate);
  const supplierCustomerVisibility = req.body.supplierCustomerVisibility;
  const requireCategoryApproval = req.body.requireCategoryApproval;

  const errors = {};
  if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 50) {
    errors.commissionRate = 'Commission must be between 0 and 50 percent.';
  }
  if (!['none', 'city', 'shipping'].includes(supplierCustomerVisibility)) {
    errors.supplierCustomerVisibility = 'Choose what suppliers may see.';
  }
  if (typeof requireCategoryApproval !== 'boolean') {
    errors.requireCategoryApproval = 'Choose whether supplier categories need approval.';
  }
  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);

  await MarketplaceSettings.findOneAndUpdate(
    { _id: 'marketplace' },
    {
      $set: {
        commissionRate: roundMoney(commissionRate),
        supplierCustomerVisibility,
        requireCategoryApproval,
        updatedBy: req.user._id,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );

  res.json({
    settings: await getMarketplaceSettings(),
    message: 'Marketplace settings saved. The commission applies to new orders.',
  });
}
