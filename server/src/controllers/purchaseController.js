import mongoose from 'mongoose';
import Purchase from '../models/Purchase.js';
import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { ApiError } from '../utils/ApiError.js';
import {
  recordSupplierPurchaseAccounting,
  recordSupplierPaymentAccounting,
} from '../services/accountingService.js';

const generatePurchaseNumber = () =>
  `PUR-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

const calculatePaymentStatus = (amountPaid, total) => {
  if (amountPaid <= 0) return 'unpaid';
  if (amountPaid >= total) return 'paid';
  return 'partial';
};

export async function listPurchases(req, res) {
  const purchases = await Purchase.find()
    .populate('supplier', 'name')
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

    const lineTotal = quantity * unitCost;
    subtotal += lineTotal;

    purchaseItems.push({
      product: product._id,
      productId: product.id,
      productName: product.name,
      productImage: product.image || '',
      quantity,
      receivedQuantity: 0,
      unitCost,
      lineTotal,
    });
  }

  const total =
    subtotal + Number(shippingCost) + Number(otherCost);

  if (Number(amountPaid) > total) {
    throw new ApiError(400, 'Paid amount cannot exceed purchase total.');
  }

  const paid = Number(amountPaid);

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
    balanceDue: total - paid,
    payments: paid > 0
      ? [{
          amount: paid,
          paymentMethod: req.body.paymentMethod || 'cash',
          paidAt: new Date(),
        }]
      : [],
    paymentStatus: calculatePaymentStatus(paid, total),
    status: 'ordered',
    expectedDate: expectedDate || null,
    notes,
  });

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
    const product = await Product.findById(update.purchaseItem.product);

    if (!product) {
      throw new ApiError(
        404,
        `Product ${update.purchaseItem.productName} no longer exists.`,
      );
    }

    const stockBefore = Number(product.stockQuantity || 0);
    const stockAfter = stockBefore + update.quantity;

    product.stockQuantity = stockAfter;
    product.inStock = stockAfter > 0;

    await product.save();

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
  }

  await purchase.save();

  // Create accounting entry when the complete purchase is received
  const isFullyReceived = purchase.items.every(
    (item) => Number(item.receivedQuantity) >= Number(item.quantity)
  );

  if (isFullyReceived) {
    await recordSupplierPurchaseAccounting({
      purchaseId: purchase._id,
      amount: purchase.total,
      currency: 'USD',
      date: purchase.receivedAt || new Date(),
      createdBy: req.user?._id || null,
    });
  }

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

  const payment = {
    amount: paymentAmount,
    paymentMethod,
    paidAt: new Date(),
  };

  purchase.payments.push(payment);
  purchase.amountPaid += paymentAmount;
  purchase.balanceDue = Math.max(0, purchase.total - purchase.amountPaid);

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
  await purchase.save();

  res.json({ purchase });
}
