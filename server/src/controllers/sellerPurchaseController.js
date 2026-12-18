/**
 * Store Owner purchases from Suppliers (restocking their own marketplace listings).
 *
 *   GET   /api/seller/purchases                 own purchase orders
 *   GET   /api/seller/purchases/:id             one own purchase order
 *   POST  /api/seller/purchases                 order supplier products (one supplier per order)
 *   POST  /api/seller/purchases/:id/receive     goods arrived → stock added to own listings
 *   PATCH /api/seller/purchases/:id/cancel      cancel before the supplier starts work
 *   POST  /api/seller/purchases/:id/payments    record a payment made to the supplier
 *
 * Supplier stock is reserved atomically when the order is placed and given back once
 * if it is cancelled. These purchases are private between the Store Owner and the
 * Supplier, so they are not posted to the platform's accounting books.
 */
import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Purchase from '../models/Purchase.js';
import SellerInventoryMovement from '../models/SellerInventoryMovement.js';
import SellerListing from '../models/SellerListing.js';
import Supplier from '../models/Supplier.js';
import SupplierProduct from '../models/SupplierProduct.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { text } from '../utils/validate.js';
import { escapeRegex, roundMoney, sellerDisplayName } from '../services/marketplaceService.js';

const MAX_LINES = 30;
const PAYMENT_METHODS = ['cash', 'bank', 'transfer', 'card', 'online'];

const newPurchaseNumber = () => `SPO-${Date.now().toString(36).toUpperCase()}-${randomInt(100, 1000)}`;

function paymentStatusFor(amountPaid, total) {
  if (amountPaid <= 0.001) return 'unpaid';
  if (amountPaid >= total - 0.001) return 'paid';
  return 'partial';
}

async function ownPurchase(req, extraSelect = '') {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Purchase not found.');
  const purchase = await Purchase.findOne({ _id: req.params.id, buyer: req.user._id, buyerType: 'store_owner' }).select(extraSelect);
  if (!purchase) throw new ApiError(404, 'Purchase not found.');
  return purchase;
}

function toSellerView(purchase) {
  const plain = purchase.toObject ? purchase.toObject() : purchase;
  return {
    id: String(plain._id),
    purchaseNumber: plain.purchaseNumber,
    supplierName: plain.supplierName,
    items: (plain.items || []).map((item) => ({
      productId: item.productId,
      productName: item.productName,
      productImage: item.productImage,
      sku: item.sku,
      supplierProduct: item.supplierProduct ? String(item.supplierProduct) : null,
      quantity: item.quantity,
      receivedQuantity: item.receivedQuantity,
      unitCost: item.unitCost,
      lineTotal: item.lineTotal,
    })),
    subtotal: plain.subtotal,
    total: plain.total,
    amountPaid: plain.amountPaid,
    balanceDue: plain.balanceDue,
    paymentStatus: plain.paymentStatus,
    payments: (plain.payments || []).map((payment) => ({
      id: String(payment._id),
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      paidAt: payment.paidAt,
      referenceNumber: payment.referenceNumber,
      notes: payment.notes,
    })),
    status: plain.status,
    fulfillmentStatus: plain.fulfillmentStatus,
    fulfillmentHistory: plain.fulfillmentHistory || [],
    orderDate: plain.orderDate,
    receivedAt: plain.receivedAt,
    notes: plain.notes,
  };
}

/** GET /api/seller/purchases?status=&search=&page=&limit= */
export async function getMyPurchases(req, res) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const filter = { buyer: req.user._id, buyerType: 'store_owner' };

  if (['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(req.query.status)) {
    filter.fulfillmentStatus = req.query.status;
  }
  if (text(req.query.search)) {
    const term = escapeRegex(text(req.query.search).slice(0, 60));
    filter.$or = [
      { purchaseNumber: { $regex: term, $options: 'i' } },
      { supplierName: { $regex: term, $options: 'i' } },
      { 'items.productName': { $regex: term, $options: 'i' } },
    ];
  }

  const [purchases, total] = await Promise.all([
    Purchase.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Purchase.countDocuments(filter),
  ]);

  res.json({
    purchases: purchases.map(toSellerView),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

/** GET /api/seller/purchases/:id */
export async function getMyPurchase(req, res) {
  const purchase = await ownPurchase(req);
  res.json({ purchase: toSellerView(purchase) });
}

/** POST /api/seller/purchases  { items: [{ supplierProductId, quantity }], notes? } */
export async function createMyPurchase(req, res) {
  const rawItems = Array.isArray(req.body.items)
    ? req.body.items
    : req.body.supplierProductId
      ? [{ supplierProductId: req.body.supplierProductId, quantity: req.body.quantity }]
      : [];

  if (!rawItems.length) throw new ApiError(400, 'Add at least one product.');
  if (rawItems.length > MAX_LINES) throw new ApiError(400, `Add up to ${MAX_LINES} products per order.`);

  const notes = text(req.body.notes);
  if (notes.length > 1000) throw new ApiError(400, 'Please keep the note under 1,000 characters.');

  // Combine repeated products.
  const wanted = new Map();
  for (const item of rawItems) {
    const id = String(item?.supplierProductId || '');
    const quantity = Number(item?.quantity);
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid supplier product.');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
      throw new ApiError(400, 'Enter a whole quantity from 1 to 100,000.', { quantity: 'Invalid quantity.' });
    }
    wanted.set(id, (wanted.get(id) || 0) + quantity);
  }

  const supplyProducts = await SupplierProduct.find({ _id: { $in: [...wanted.keys()] } })
    .populate('catalogProduct', 'id name image')
    .lean();

  if (supplyProducts.length !== wanted.size) throw new ApiError(404, 'A product is no longer available.');

  const supplierIds = new Set(supplyProducts.map((product) => String(product.supplier)));
  if (supplierIds.size !== 1) {
    throw new ApiError(400, 'Please place a separate order for each supplier.');
  }

  const supplier = await Supplier.findOne({ _id: [...supplierIds][0], status: 'active' }).lean();
  if (!supplier) throw new ApiError(400, 'This supplier is not taking orders right now.');

  for (const product of supplyProducts) {
    if (product.status !== 'approved' || !product.catalogProduct) {
      throw new ApiError(409, `“${product.name}” is not available to order.`);
    }
    const quantity = wanted.get(String(product._id));
    if (quantity < product.minOrderQuantity) {
      throw new ApiError(400, `The minimum order for “${product.name}” is ${product.minOrderQuantity}.`, {
        quantity: `Minimum ${product.minOrderQuantity}.`,
      });
    }
  }

  // Reserve supplier stock atomically; roll back on any failure.
  const reserved = [];
  try {
    for (const product of supplyProducts) {
      const quantity = wanted.get(String(product._id));
      const updated = await SupplierProduct.findOneAndUpdate(
        { _id: product._id, status: 'approved', availableQuantity: { $gte: quantity } },
        { $inc: { availableQuantity: -quantity } },
        { new: true },
      );
      if (!updated) {
        throw new ApiError(409, `Only ${product.availableQuantity} “${product.name}” available. Please lower the quantity.`);
      }
      reserved.push({ id: product._id, quantity });
    }
  } catch (error) {
    for (const entry of reserved) {
      await SupplierProduct.updateOne({ _id: entry.id }, { $inc: { availableQuantity: entry.quantity } });
    }
    throw error;
  }

  const buyer = await User.findById(req.user._id).select('firstName lastName email phone store').lean();
  const contactName = [buyer.firstName, buyer.lastName].filter(Boolean).join(' ');

  const items = supplyProducts.map((product) => {
    const quantity = wanted.get(String(product._id));
    return {
      product: product.catalogProduct._id,
      productId: product.catalogProduct.id,
      productName: product.name,
      productImage: product.images?.[0] || product.catalogProduct.image || '',
      supplierProduct: product._id,
      sku: product.sku,
      quantity,
      receivedQuantity: 0,
      unitCost: product.unitPrice,
      lineTotal: roundMoney(product.unitPrice * quantity),
    };
  });

  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0));
  const now = new Date();

  try {
    const purchase = await Purchase.create({
      purchaseNumber: newPurchaseNumber(),
      supplier: supplier._id,
      supplierName: supplier.companyName || supplier.name,
      buyerType: 'store_owner',
      buyer: req.user._id,
      buyerName: sellerDisplayName(buyer),
      buyerContact: {
        storeName: buyer.store?.name || '',
        contactName,
        email: buyer.store?.businessEmail || buyer.email,
        phone: buyer.store?.businessPhone || buyer.phone || '',
        address: buyer.store?.address || '',
        city: buyer.store?.city || '',
        country: buyer.store?.country || '',
      },
      items,
      subtotal,
      shippingCost: 0,
      otherCost: 0,
      total: subtotal,
      amountPaid: 0,
      balanceDue: subtotal,
      payments: [],
      paymentStatus: 'unpaid',
      status: 'ordered',
      fulfillmentStatus: 'pending',
      fulfillmentHistory: [{ status: 'pending', at: now, note: 'Order placed by Store Owner', by: 'store_owner' }],
      supplierStock: { status: 'reserved', restoredAt: null },
      orderDate: now,
      notes,
    });

    res.status(201).json({ purchase: toSellerView(purchase), message: `Purchase order ${purchase.purchaseNumber} sent to ${purchase.supplierName}.` });
  } catch (error) {
    for (const entry of reserved) {
      await SupplierProduct.updateOne({ _id: entry.id }, { $inc: { availableQuantity: entry.quantity } });
    }
    throw error;
  }
}

/**
 * POST /api/seller/purchases/:id/receive
 * Only once the supplier has shipped. Received stock is added to the Store Owner's listing
 * for each catalog product (a new listing is created for review when none exists).
 */
export async function receiveMyPurchase(req, res) {
  const existing = await ownPurchase(req);
  if (existing.fulfillmentStatus !== 'shipped') {
    throw new ApiError(400, existing.fulfillmentStatus === 'delivered'
      ? 'This purchase was already received.'
      : 'You can receive a purchase once the supplier has shipped it.');
  }

  const now = new Date();

  // Claim the purchase so a double click can't add stock twice.
  const purchase = await Purchase.findOneAndUpdate(
    { _id: existing._id, buyer: req.user._id, fulfillmentStatus: 'shipped', receivedAt: null },
    { $set: { receivedAt: now } },
    { new: true },
  );
  if (!purchase) throw new ApiError(409, 'This purchase is already being received.');

  const created = [];

  for (const item of purchase.items) {
    const remaining = item.quantity - item.receivedQuantity;
    if (remaining <= 0) continue;

    let listing = await SellerListing.findOneAndUpdate(
      { seller: req.user._id, product: item.product },
      { $inc: { stockQuantity: remaining } },
      { new: true },
    );

    if (!listing) {
      const catalog = await Product.findById(item.product).select('price category').lean();
      try {
        listing = await SellerListing.create({
          product: item.product,
          seller: req.user._id,
          sellerSKU: item.sku || '',
          price: catalog?.price || roundMoney(item.unitCost * 1.5),
          costPrice: item.unitCost,
          stockQuantity: remaining,
          // Starts in the product's current category; the Store Owner can pick
          // another one when editing, and LUXORA admin decides on approval.
          suggestedCategory: catalog?.category || '',
          status: 'pending',
        });
        created.push(item.productName);
      } catch (error) {
        if (error.code !== 11000) throw error;
        listing = await SellerListing.findOneAndUpdate(
          { seller: req.user._id, product: item.product },
          { $inc: { stockQuantity: remaining } },
          { new: true },
        );
      }
    }

    await SellerInventoryMovement.create({
      seller: req.user._id,
      listing: listing._id,
      product: item.product,
      type: 'purchase_received',
      quantityChange: remaining,
      previousQuantity: listing.stockQuantity - remaining,
      newQuantity: listing.stockQuantity,
      referenceType: 'purchase',
      referenceNumber: purchase.purchaseNumber,
      note: `Received from ${purchase.supplierName}`,
      createdBy: req.user._id,
    });

    item.receivedQuantity = item.quantity;
  }

  purchase.status = 'received';
  purchase.fulfillmentStatus = 'delivered';
  purchase.fulfillmentHistory.push({ status: 'delivered', at: now, note: 'Received by Store Owner', by: 'store_owner' });
  await purchase.save();

  res.json({
    purchase: toSellerView(purchase),
    message: created.length
      ? `Stock received. New listings were created for review: ${created.join(', ')}. Set your selling price in My Listings.`
      : 'Stock received and added to your listings.',
  });
}

/** PATCH /api/seller/purchases/:id/cancel — only while the supplier hasn't started. */
export async function cancelMyPurchase(req, res) {
  const existing = await ownPurchase(req);
  if (existing.fulfillmentStatus !== 'pending') {
    throw new ApiError(400, 'This purchase can no longer be cancelled because the supplier has started work on it.');
  }
  if (Number(existing.amountPaid || 0) > 0) {
    throw new ApiError(400, 'This purchase has payments recorded. Please contact the supplier to arrange a refund first.');
  }

  const now = new Date();
  const reason = text(req.body.reason).slice(0, 300) || 'Cancelled by Store Owner';

  const purchase = await Purchase.findOneAndUpdate(
    { _id: existing._id, buyer: req.user._id, fulfillmentStatus: 'pending' },
    {
      $set: { fulfillmentStatus: 'cancelled', status: 'cancelled', balanceDue: 0 },
      $push: { fulfillmentHistory: { status: 'cancelled', at: now, note: reason, by: 'store_owner' } },
    },
    { new: true },
  );
  if (!purchase) throw new ApiError(409, 'This purchase changed meanwhile. Please refresh.');

  // Give the supplier their stock back exactly once.
  const claim = await Purchase.updateOne(
    { _id: purchase._id, 'supplierStock.status': 'reserved' },
    { $set: { 'supplierStock.status': 'restored', 'supplierStock.restoredAt': now } },
  );
  if (claim.modifiedCount) {
    for (const item of purchase.items) {
      if (item.supplierProduct) {
        await SupplierProduct.updateOne({ _id: item.supplierProduct }, { $inc: { availableQuantity: item.quantity } });
      }
    }
  }

  const fresh = await Purchase.findById(purchase._id);
  res.json({ purchase: toSellerView(fresh), message: 'Purchase cancelled.' });
}

/** POST /api/seller/purchases/:id/payments  { amount, paymentMethod, referenceNumber?, notes? } */
export async function addMyPurchasePayment(req, res) {
  const existing = await ownPurchase(req);
  if (existing.status === 'cancelled') throw new ApiError(400, 'This purchase was cancelled.');

  const amount = roundMoney(Number(req.body.amount));
  const paymentMethod = text(req.body.paymentMethod) || 'bank';
  const referenceNumber = text(req.body.referenceNumber).slice(0, 100);
  const notes = text(req.body.notes).slice(0, 500);

  if (!Number.isFinite(amount) || amount <= 0) throw new ApiError(400, 'Enter a payment amount greater than 0.', { amount: 'Invalid amount.' });
  if (!PAYMENT_METHODS.includes(paymentMethod)) throw new ApiError(400, 'Choose a valid payment method.');
  if (amount > Number(existing.balanceDue) + 0.001) {
    throw new ApiError(400, `The payment is more than the balance due (${existing.balanceDue.toFixed(2)}).`, { amount: 'Too much.' });
  }

  // Conditional update: two simultaneous payments can't overpay.
  const purchase = await Purchase.findOneAndUpdate(
    { _id: existing._id, buyer: req.user._id, balanceDue: { $gte: amount - 0.001 }, status: { $ne: 'cancelled' } },
    {
      $inc: { amountPaid: amount, balanceDue: -amount },
      $push: { payments: { amount, paymentMethod, paidAt: new Date(), referenceNumber, notes, recordedBy: req.user._id } },
    },
    { new: true },
  );
  if (!purchase) throw new ApiError(409, 'The balance changed meanwhile. Please refresh and try again.');

  purchase.balanceDue = roundMoney(Math.max(0, purchase.balanceDue));
  purchase.amountPaid = roundMoney(purchase.amountPaid);
  purchase.paymentStatus = paymentStatusFor(purchase.amountPaid, purchase.total);
  await purchase.save();

  res.status(201).json({ purchase: toSellerView(purchase), message: 'Payment recorded.' });
}