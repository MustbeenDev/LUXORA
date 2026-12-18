import mongoose from 'mongoose';
import Purchase from '../models/Purchase.js';
import SupplierProduct from '../models/SupplierProduct.js';
import { ApiError } from '../utils/ApiError.js';
import { roundMoney } from '../services/marketplaceService.js';
import { summarizeBuyers } from './supplierOrderController.js';

const FULFILLMENT = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

function effectiveFulfillment(purchase) {
  if (purchase.status === 'cancelled') return 'cancelled';
  if (purchase.status === 'received') return 'delivered';
  return purchase.fulfillmentStatus || 'pending';
}

/**
 * GET /api/supplier/dashboard
 * Every figure is calculated from this supplier's own records.
 */
export async function getMyDashboard(req, res) {
  const supplierId = req.supplier._id;

  const [allPurchases, productCounts, products] = await Promise.all([
    Purchase.find({ supplier: supplierId }).sort({ orderDate: -1, createdAt: -1 }).lean(),
    SupplierProduct.aggregate([
      { $match: { supplier: supplierId } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]),
    SupplierProduct.find({ supplier: supplierId }).select('name sku images availableQuantity status').lean(),
  ]);

  const purchases = allPurchases.filter((purchase) => purchase.status !== 'cancelled');

  const statusCounts = Object.fromEntries(FULFILLMENT.map((status) => [status, 0]));
  for (const purchase of allPurchases) statusCounts[effectiveFulfillment(purchase)] += 1;

  const totalPurchaseAmount = roundMoney(purchases.reduce((sum, purchase) => sum + Number(purchase.total || 0), 0));
  const totalPaid = roundMoney(purchases.reduce((sum, purchase) => sum + Number(purchase.amountPaid || 0), 0));
  const totalDue = roundMoney(purchases.reduce((sum, purchase) => sum + Number(purchase.balanceDue || 0), 0));
  const totalQuantity = purchases.reduce(
    (sum, purchase) => sum + (purchase.items || []).reduce((s, item) => s + Number(item.quantity || 0), 0),
    0,
  );

  // Product-wise performance (top 5 by quantity ordered).
  const perf = new Map();
  for (const purchase of purchases) {
    for (const item of purchase.items || []) {
      const key = item.supplierProduct ? String(item.supplierProduct) : `cat:${item.productId}`;
      const row = perf.get(key) || { key, name: item.productName, sku: item.sku || '', timesOrdered: 0, quantity: 0, value: 0 };
      row.timesOrdered += 1;
      row.quantity += Number(item.quantity || 0);
      row.value = roundMoney(row.value + Number(item.lineTotal || 0));
      perf.set(key, row);
    }
  }

  const productTotals = Object.fromEntries(productCounts.map((row) => [row._id, row.n]));

  const recentPurchases = allPurchases.slice(0, 5).map((purchase) => ({
    _id: purchase._id,
    purchaseNumber: purchase.purchaseNumber,
    buyerType: purchase.buyerType || 'platform',
    buyerName: purchase.buyerType === 'store_owner'
      ? purchase.buyerContact?.storeName || purchase.buyerName || 'Store Owner'
      : 'LUXORA Marketplace',
    itemCount: (purchase.items || []).reduce((s, item) => s + Number(item.quantity || 0), 0),
    total: purchase.total,
    amountPaid: purchase.amountPaid,
    balanceDue: purchase.balanceDue,
    paymentStatus: purchase.paymentStatus,
    status: purchase.status,
    fulfillmentStatus: effectiveFulfillment(purchase),
    orderDate: purchase.orderDate,
    expectedDate: purchase.expectedDate,
  }));

  res.json({
    supplier: {
      id: req.supplier._id,
      name: req.supplier.name,
      companyName: req.supplier.companyName,
    },
    summary: {
      // Kept for existing screens.
      totalPurchases: purchases.length,
      totalPurchaseAmount,
      totalPaid,
      totalDue,
      // Marketplace supplier figures.
      totalOrders: allPurchases.length,
      totalQuantityOrdered: totalQuantity,
      suppliedProducts: products.length,
      approvedProducts: productTotals.approved || 0,
      pendingProducts: productTotals.pending || 0,
      lowStockProducts: products.filter((product) => product.status === 'approved' && product.availableQuantity <= 5).length,
      pendingOrders: statusCounts.pending,
      processingOrders: statusCounts.processing,
      shippedOrders: statusCounts.shipped,
      deliveredOrders: statusCounts.delivered,
      cancelledOrders: statusCounts.cancelled,
    },
    statusCounts,
    topProducts: [...perf.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
    // Who orders from this supplier most (LUXORA or Store Owners; never final customers).
    topBuyers: summarizeBuyers(purchases).slice(0, 5),
    recentPurchases,
  });
}

export async function getMyPurchases(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const filter = {
    supplier: req.supplier._id,
    status: { $ne: 'cancelled' },
  };

  const [purchases, total] = await Promise.all([
    Purchase.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-notes -buyerContact')
      .lean(),

    Purchase.countDocuments(filter),
  ]);

  res.json({
    purchases,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function getMyPurchaseById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'Purchase order not found.');
  }

  const purchase = await Purchase.findOne({
    _id: req.params.id,
    supplier: req.supplier._id,
    status: { $ne: 'cancelled' },
  })
    .select('-notes')
    .lean();

  if (!purchase) {
    throw new ApiError(404, 'Purchase order not found.');
  }

  res.json({ purchase });
}