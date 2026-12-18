import mongoose from 'mongoose';
import Purchase from '../models/Purchase.js';
import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import InventoryMovement from '../models/InventoryMovement.js';
import SupplierProduct from '../models/SupplierProduct.js';
import JournalEntry from '../models/JournalEntry.js';
import { ApiError } from '../utils/ApiError.js';
import {
  createAutomaticJournalEntry,
  recordSupplierPurchaseAccounting,
  recordSupplierPaymentAccounting,
} from '../services/accountingService.js';

const STORE_OWNER_PURCHASE =
  'This purchase belongs to a Store Owner. It is received, paid and cancelled from the Seller Portal.';

function assertPlatformPurchase(purchase) {
  if (purchase.buyerType === 'store_owner') {
    throw new ApiError(400, STORE_OWNER_PURCHASE);
  }
}

const generatePurchaseNumber = () =>
  `PUR-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

const calculatePaymentStatus = (amountPaid, total) => {
  if (amountPaid <= 0) return 'unpaid';
  if (amountPaid >= total) return 'paid';
  return 'partial';
};

/** GET /api/admin/purchases?buyerType=&supplier=&buyer=&status= */
export async function listPurchases(req, res) {
  const filter = {};

  if (req.query.buyerType === 'store_owner') filter.buyerType = 'store_owner';
  if (req.query.buyerType === 'platform') filter.buyerType = { $ne: 'store_owner' };
  if (req.query.supplier && mongoose.isValidObjectId(req.query.supplier)) filter.supplier = req.query.supplier;
  if (req.query.buyer && mongoose.isValidObjectId(req.query.buyer)) filter.buyer = req.query.buyer;
  if (['draft', 'ordered', 'partially_received', 'received', 'cancelled'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const purchases = await Purchase.find(filter)
    .populate('supplier', 'name')
    .populate('buyer', 'firstName lastName email store.name')
    .sort({ createdAt: -1 });

  res.json({ purchases });
}

export async function getPurchase(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid purchase ID.');
  }

  const purchase = await Purchase.findById(req.params.id)
    .populate('supplier', 'name');

  if (!purchase) {
    throw new ApiError(404, 'Purchase not found.');
  }

  res.json({ purchase });
}


export async function createPurchase(req, res) {
  const {
    supplierId,
    items,
    shippingCost = 0,
    otherCost = 0,
    amountPaid = 0,
    expectedDate = null,
    notes = '',
    paymentMethod = 'cash',
    paymentDate,
    referenceNumber = '',
    accountName = '',
    paymentNotes = '',
  } = req.body;

  if (!mongoose.isValidObjectId(supplierId)) {
    throw new ApiError(400, 'Please select a valid supplier.');
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Add at least one product.');
  }

  if (
    !Number.isFinite(Number(shippingCost)) ||
    Number(shippingCost) < 0 ||
    !Number.isFinite(Number(otherCost)) ||
    Number(otherCost) < 0 ||
    !Number.isFinite(Number(amountPaid)) ||
    Number(amountPaid) < 0
  ) {
    throw new ApiError(400, 'Invalid purchase amounts.');
  }

  const supplier = await Supplier.findById(supplierId);

  if (!supplier || supplier.status !== 'active') {
    throw new ApiError(400, 'Selected supplier is unavailable.');
  }

  const purchaseItems = [];
  let subtotal = 0;

  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Number(item.quantity);
    const unitCost = Number(item.unitCost);

    if (
      !Number.isInteger(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !Number.isFinite(unitCost) ||
      unitCost < 0
    ) {
      throw new ApiError(400, 'Invalid product, quantity, or unit cost.');
    }

    const product = await Product.findOne({ id: productId });

    if (!product) {
      throw new ApiError(404, `Product ${productId} not found.`);
    }

    // Optional link to the supplier's own product (for supplier analytics).
    let supplyProduct = null;
    if (item.supplierProductId) {
      if (!mongoose.isValidObjectId(item.supplierProductId)) {
        throw new ApiError(400, 'Invalid supplier product.');
      }
      supplyProduct = await SupplierProduct.findOne({ _id: item.supplierProductId, supplier: supplier._id }).lean();
      if (!supplyProduct) {
        throw new ApiError(400, 'That supplier product does not belong to the selected supplier.');
      }
    }

    const lineTotal = quantity * unitCost;
    subtotal += lineTotal;

    purchaseItems.push({
      product: product._id,
      productId: product.id,
      productName: product.name,
      productImage: product.image || '',
      supplierProduct: supplyProduct?._id || null,
      sku: supplyProduct?.sku || '',
      quantity,
      receivedQuantity: 0,
      unitCost,
      lineTotal,
    });
  }

  const total =
    subtotal + Number(shippingCost) + Number(otherCost);

  const paid = Number(amountPaid);

  if (paid > total) {
    throw new ApiError(400, 'Paid amount cannot exceed purchase total.');
  }

  const paidAt = paymentDate
    ? new Date(paymentDate)
    : new Date();

  if (paid > 0 && Number.isNaN(paidAt.getTime())) {
    throw new ApiError(400, 'Invalid payment date.');
  }

  const purchase = await Purchase.create({
    purchaseNumber: generatePurchaseNumber(),
    supplier: supplier._id,
    supplierName: supplier.name,
    items: purchaseItems,
    subtotal,
    shippingCost: Number(shippingCost),
    otherCost: Number(otherCost),
    total,
    amountPaid: paid,
    balanceDue: Math.max(0, total - paid),

    payments: paid > 0
      ? [{
          amount: paid,
          paymentMethod,
          paidAt,
          referenceNumber,
          accountName,
          notes: paymentNotes,
          recordedBy: req.user?._id || null,
        }]
      : [],

    paymentStatus: calculatePaymentStatus(paid, total),
    status: 'ordered',
    buyerType: 'platform',
    buyer: null,
    buyerName: 'LUXORA',
    fulfillmentStatus: 'pending',
    fulfillmentHistory: [{ status: 'pending', at: new Date(), note: 'Purchase order created by admin', by: 'admin' }],
    expectedDate: expectedDate || null,
    notes,
  });

   // Record supplier purchase accounting immediately.
  await recordSupplierPurchaseAccounting({
    purchaseId: purchase._id,
    amount: purchase.total,
    currency: 'USD',
    date: purchase.orderDate || new Date(),
    createdBy: req.user?._id || null,
  });

  // Record initial supplier payment separately.
  if (paid > 0) {
    const initialPayment = purchase.payments[0];

    await recordSupplierPaymentAccounting({
      paymentId: initialPayment._id,
      amount: initialPayment.amount,
      paymentMethod: initialPayment.paymentMethod,
      date: initialPayment.paidAt,
      createdBy: req.user?._id || null,
    });
  }

  res.status(201).json({ purchase });
}


export async function receivePurchase(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid purchase ID.');
  }

  const purchase = await Purchase.findById(req.params.id);

  if (!purchase) {
    throw new ApiError(404, 'Purchase not found.');
  }

  assertPlatformPurchase(purchase);

  if (['cancelled', 'received'].includes(purchase.status)) {
    throw new ApiError(400, 'This purchase cannot receive more stock.');
  }

  const receivedItems = req.body.items;

  if (!Array.isArray(receivedItems) || receivedItems.length === 0) {
    throw new ApiError(400, 'Provide received product quantities.');
  }

  const updates = [];

  for (const received of receivedItems) {
    const productId = Number(received.productId);
    const quantity = Number(received.quantity);

    if (
      !Number.isInteger(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      throw new ApiError(400, 'Invalid received quantity.');
    }

    const purchaseItem = purchase.items.find(
      (item) => item.productId === productId,
    );

    if (!purchaseItem) {
      throw new ApiError(
        400,
        `Product ${productId} is not in this purchase.`,
      );
    }

    const alreadyQueued = updates
      .filter((update) => update.purchaseItem === purchaseItem)
      .reduce((total, update) => total + update.quantity, 0);

    const remaining =
      purchaseItem.quantity -
      purchaseItem.receivedQuantity -
      alreadyQueued;

    if (quantity > remaining) {
      throw new ApiError(
        400,
        `Received quantity exceeds remaining quantity for ${purchaseItem.productName}.`,
      );
    }

    updates.push({ purchaseItem, quantity });
  }

  const movementRecords = [];

  for (const update of updates) {
    // Atomic increase: never overwrites stock that orders took meanwhile.
    const product = await Product.findByIdAndUpdate(
      update.purchaseItem.product,
      { $inc: { stockQuantity: update.quantity }, $set: { inStock: true } },
      { new: true },
    );

    if (!product) {
      throw new ApiError(
        404,
        `Product ${update.purchaseItem.productName} no longer exists.`,
      );
    }

    const stockAfter = Number(product.stockQuantity || 0);
    const stockBefore = stockAfter - update.quantity;

    update.purchaseItem.receivedQuantity += update.quantity;

    movementRecords.push({
      product: product._id,
      productId: product.id,
      productName: product.name,
      type: 'purchase_received',
      quantity: update.quantity,
      stockBefore,
      stockAfter,
      referenceType: 'purchase',
      referenceId: purchase._id,
      referenceNumber: purchase.purchaseNumber,
      note: `Stock received from purchase ${purchase.purchaseNumber}`,
    });
  }

  if (movementRecords.length > 0) {
    await InventoryMovement.insertMany(movementRecords);
  }

  const allReceived = purchase.items.every(
    (item) => item.receivedQuantity >= item.quantity,
  );

  const anyReceived = purchase.items.some(
    (item) => item.receivedQuantity > 0,
  );

  purchase.status = allReceived
    ? 'received'
    : anyReceived
      ? 'partially_received'
      : 'ordered';

  if (allReceived) {
    purchase.receivedAt = new Date();
    purchase.fulfillmentStatus = 'delivered';
    purchase.fulfillmentHistory.push({ status: 'delivered', at: new Date(), note: 'Received by LUXORA', by: 'admin' });
  }

  await purchase.save();



  res.json({ purchase });
}

export async function updatePurchasePayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid purchase ID.');
  }

  const purchase = await Purchase.findById(req.params.id);

  if (!purchase) {
    throw new ApiError(404, 'Purchase not found.');
  }

  assertPlatformPurchase(purchase);

  if (purchase.status === 'cancelled') {
    throw new ApiError(400, 'Cancelled purchases cannot receive payments.');
  }

  const paymentAmount = Number(req.body.amount);

  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    throw new ApiError(400, 'Enter a valid payment amount.');
  }

  if (purchase.amountPaid + paymentAmount > purchase.total) {
    throw new ApiError(400, 'Payment exceeds the remaining balance.');
  }

  const paymentMethod = req.body.paymentMethod || 'cash';

  const paidAt = req.body.paidAt
    ? new Date(req.body.paidAt)
    : new Date();

  if (Number.isNaN(paidAt.getTime())) {
    throw new ApiError(400, 'Invalid payment date.');
  }

  const payment = {
    amount: paymentAmount,
    paymentMethod,
    paidAt,
    referenceNumber: String(req.body.referenceNumber || '').trim(),
    accountName: String(req.body.accountName || '').trim(),
    notes: String(req.body.paymentNotes || '').trim(),
    recordedBy: req.user?._id || null,
  };

  purchase.payments.push(payment);

  purchase.amountPaid += paymentAmount;
  purchase.balanceDue = Math.max(
    0,
    purchase.total - purchase.amountPaid,
  );

  purchase.paymentStatus = calculatePaymentStatus(
    purchase.amountPaid,
    purchase.total,
  );

  await purchase.save();

  const savedPayment = purchase.payments[purchase.payments.length - 1];

  await recordSupplierPaymentAccounting({
    paymentId: savedPayment._id,
    amount: savedPayment.amount,
    paymentMethod: savedPayment.paymentMethod,
    date: savedPayment.paidAt,
    createdBy: req.user?._id || null,
  });

  res.json({ purchase });
}

export async function cancelPurchase(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid purchase ID.');
  }

  const purchase = await Purchase.findById(req.params.id);

  if (!purchase) {
    throw new ApiError(404, 'Purchase not found.');
  }

  assertPlatformPurchase(purchase);

  if (purchase.status === 'cancelled') {
    throw new ApiError(400, 'Purchase is already cancelled.');
  }

  if (purchase.items.some((item) => item.receivedQuantity > 0)) {
    throw new ApiError(
      400,
      'A purchase with received stock cannot be cancelled.',
    );
  }

  if (purchase.amountPaid > 0) {
    throw new ApiError(
      400,
      'A purchase with recorded payments cannot be cancelled. Record its refund first.',
    );
  }

  purchase.status = 'cancelled';
  purchase.fulfillmentStatus = 'cancelled';
  purchase.fulfillmentHistory.push({ status: 'cancelled', at: new Date(), note: 'Cancelled by admin', by: 'admin' });
  await purchase.save();

  // The purchase was booked as inventory + supplier payable when it was created;
  // cancelling it reverses that entry (idempotent per purchase).
  const booked = await JournalEntry.exists({ idempotencyKey: `supplier_purchase:${purchase._id}` });

  if (booked && Number(purchase.total) > 0) {
    try {
      await createAutomaticJournalEntry({
        sourceType: 'supplier_purchase',
        sourceId: `${purchase._id}-cancel`,
        memo: `Supplier purchase ${purchase.purchaseNumber} cancelled`,
        currency: 'USD',
        date: new Date(),
        createdBy: req.user?._id || null,
        lines: [
          { accountCode: '2000', debit: Number(purchase.total), credit: 0, description: 'Supplier payable cancelled' },
          { accountCode: '1200', debit: 0, credit: Number(purchase.total), description: 'Ordered inventory cancelled' },
        ],
      });
    } catch (error) {
      console.error(`⚠️  Purchase ${purchase.purchaseNumber} cancelled, but its accounting reversal failed: ${error.message}`);
    }
  }

  res.json({ purchase });
}
