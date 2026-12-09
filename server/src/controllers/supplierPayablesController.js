
import Purchase from '../models/Purchase.js';
import { ApiError } from '../utils/ApiError.js';

const getSupplierName = (supplier) => {
  if (!supplier) return 'Unknown Supplier';
  if (typeof supplier === 'string') return supplier;

  return (
    supplier.name ||
    supplier.companyName ||
    supplier.businessName ||
    'Unknown Supplier'
  );
};

/**
 * GET /api/admin/supplier-payables
 * Returns outstanding supplier balances from existing purchases.
 */
export async function getSupplierPayables(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const search = String(req.query.search || '').trim().toLowerCase();

  const purchases = await Purchase.find({
    balanceDue: { $gt: 0 },
  })
    .populate('supplier')
    .sort({ createdAt: -1 })
    .lean();

  const outstanding = purchases
    .filter((purchase) => {
      const status = String(purchase.status || '').toLowerCase();
      if (status === 'cancelled' || status === 'canceled') return false;

      const supplierName = getSupplierName(purchase.supplier).toLowerCase();
      const purchaseNumber = String(purchase.purchaseNumber || '').toLowerCase();

      return (
        !search ||
        supplierName.includes(search) ||
        purchaseNumber.includes(search)
      );
    })
    .map((purchase) => ({
      _id: purchase._id,
      purchaseNumber: purchase.purchaseNumber,
      supplier: purchase.supplier,
      supplierName: getSupplierName(purchase.supplier),
      totalAmount: Number(purchase.totalAmount || 0),
      amountPaid: Number(purchase.amountPaid || 0),
      balanceDue: Number(purchase.balanceDue || 0),
      paymentStatus: purchase.paymentStatus,
      purchaseStatus: purchase.status,
      createdAt: purchase.createdAt,
    }));

  const totalOutstanding = outstanding.reduce(
    (sum, purchase) => sum + purchase.balanceDue,
    0,
  );

  const totalPaid = outstanding.reduce(
    (sum, purchase) => sum + purchase.amountPaid,
    0,
  );

  const startIndex = (page - 1) * limit;

  res.json({
    summary: {
      totalPayables: totalOutstanding,
      totalPaid,
      outstandingPurchases: outstanding.length,
      unpaidPurchases: outstanding.filter(
        (purchase) => purchase.paymentStatus === 'unpaid',
      ).length,
      partiallyPaidPurchases: outstanding.filter(
        (purchase) => purchase.paymentStatus === 'partial',
      ).length,
    },
    purchases: outstanding.slice(startIndex, startIndex + limit),
    pagination: {
      page,
      limit,
      total: outstanding.length,
      totalPages: Math.ceil(outstanding.length / limit),
    },
  });
}
