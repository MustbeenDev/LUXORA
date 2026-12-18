import Order from '../models/Order.js';
import Product from '../models/Product.js';
import ReturnRequest from '../models/ReturnRequest.js';
import InventoryMovement from '../models/InventoryMovement.js';
import SellerInventoryMovement from '../models/SellerInventoryMovement.js';
import SellerListing from '../models/SellerListing.js';
import { ApiError } from '../utils/ApiError.js';
import { createAutomaticJournalEntry } from '../services/accountingService.js';
import { roundMoney, sameId } from '../services/marketplaceService.js';

const makeReturnNumber = () =>
  `RET-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

// Customer submits a return request using order number and checkout email.
export async function createReturnRequest(req, res) {
  const orderId = String(req.params.id || '').trim().toUpperCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const reason = String(req.body.reason || '').trim();
  const requestedItems = Array.isArray(req.body.items) ? req.body.items : [];

  if (!email || !reason || !requestedItems.length) {
    throw new ApiError(400, 'Email, reason and at least one item are required.');
  }

  const order = await Order.findOne({ id: orderId });

  if (!order || order.contact?.email?.toLowerCase() !== email) {
    throw new ApiError(404, 'Order not found with these details.');
  }

  if (order.status !== 'delivered') {
    throw new ApiError(400, 'Only delivered orders can be returned.');
  }

  if (order.paymentStatus !== 'paid') {
    throw new ApiError(400, 'This order is not marked as paid.');
  }

  const existingRequests = await ReturnRequest.find({
    orderId,
    status: { $in: ['requested', 'approved', 'received'] },
  }).lean();

  const alreadyRequested = new Map();

  existingRequests.forEach((request) => {
    request.items.forEach((item) => {
      alreadyRequested.set(
        item.productId,
        (alreadyRequested.get(item.productId) || 0) + item.quantity,
      );
    });
  });

  const items = requestedItems.map((requested) => {
    const productId = Number(requested.productId);
    const quantity = Number(requested.quantity);
    const orderedItem = order.items.find((item) => item.id === productId);

    if (!orderedItem || !Number.isInteger(quantity) || quantity < 1) {
      throw new ApiError(400, 'Invalid product or return quantity.');
    }

    const remaining =
      orderedItem.quantity - (alreadyRequested.get(productId) || 0);

    if (quantity > remaining) {
      throw new ApiError(
        400,
        `Return quantity exceeds the remaining quantity for ${orderedItem.name}.`,
      );
    }

    // Count this item immediately to prevent duplicate product IDs
    // from exceeding the ordered quantity in the same request.
    alreadyRequested.set(
      productId,
      (alreadyRequested.get(productId) || 0) + quantity,
    );

    return {
      productId,
      name: orderedItem.name,
      quantity,
      unitPrice: Number(orderedItem.price || 0),
      reason: String(requested.reason || '').trim().slice(0, 300),
    };
  });

  const refundAmount = items.reduce(
    (total, item) => total + item.quantity * item.unitPrice,
    0,
  );

  const returnRequest = await ReturnRequest.create({
    returnNumber: makeReturnNumber(),
    orderId,
    customerEmail: email,
    items,
    reason: reason.slice(0, 500),
    refundAmount,
    history: [
      {
        status: 'requested',
        note: 'Return request submitted by customer.',
      },
    ],
  });

  res.status(201).json({
    message: 'Return request submitted successfully.',
    returnRequest,
  });
}

// Admin: list return requests.
export async function listReturnRequests(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const status = String(req.query.status || '').trim();

  const filter = {};

  if (['requested', 'approved', 'rejected', 'received', 'refunded'].includes(status)) {
    filter.status = status;
  }

  const [requests, total, summary] = await Promise.all([
    ReturnRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    ReturnRequest.countDocuments(filter),

    ReturnRequest.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          refundAmount: { $sum: '$refundAmount' },
        },
      },
    ]),
  ]);

  res.json({
    requests,
    summary,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

// Admin: approve, reject, reopen, or change an eligible return status.
export async function updateReturnRequest(req, res) {
  const nextStatus = String(req.body.status || '').trim().toLowerCase();
  const adminNote = String(req.body.adminNote || '').trim().slice(0, 500);

  const request = await ReturnRequest.findById(req.params.id);

  if (!request) {
    throw new ApiError(404, 'Return request not found.');
  }

  const previousStatus = request.status;
  const allowedTransitions = {
    requested: ['approved', 'rejected'],
    approved: ['requested', 'rejected'],
    rejected: ['requested'],
  };

  if (['received', 'refunded'].includes(previousStatus)) {
    throw new ApiError(400, `Direct status changes are not allowed after a return is ${previousStatus}.`);
  }

  if (!allowedTransitions[previousStatus]?.includes(nextStatus)) {
    throw new ApiError(400, `Status change from ${previousStatus} to ${nextStatus || 'the selected status'} is not allowed.`);
  }

  const now = new Date();
  request.status = nextStatus;
  request.adminNote = adminNote;
  request.history.push({
    previousStatus,
    status: nextStatus,
    newStatus: nextStatus,
    note: adminNote || `Return request changed from ${previousStatus} to ${nextStatus}.`,
    at: now,
  });

  await request.save();

  res.json({
    message: `Return request ${nextStatus}.`,
    returnRequest: request,
  });
}

// Admin: receive returned goods and automatically restock inventory.
export async function markReturnReceived(req, res) {
  const existingRequest = await ReturnRequest.findById(req.params.id);

  if (!existingRequest) {
    throw new ApiError(404, 'Return request not found.');
  }

  if (existingRequest.status !== 'approved') {
    throw new ApiError(400, 'Only approved returns can be marked as received.');
  }

  if (existingRequest.restockStatus === 'completed') {
    throw new ApiError(400, 'This return has already been restocked.');
  }

  const request = await ReturnRequest.findOneAndUpdate(
    { _id: req.params.id, status: 'approved', restockStatus: 'not_started' },
    { $set: { restockStatus: 'restocking' } },
    { new: true },
  );

  if (!request) {
    throw new ApiError(400, 'This return is already being restocked or has been restocked.');
  }

  const groupedItems = new Map();

  request.items.forEach((item) => {
    const productId = Number(item.productId);
    const quantity = Number(item.quantity);

    const existing = groupedItems.get(productId);
    if (existing) {
      existing.quantity += quantity;
    } else {
      groupedItems.set(productId, {
        productId,
        name: item.name,
        quantity,
      });
    }
  });

  // Marketplace items go back to the Store Owner's listing they were sold from;
  // platform items go back to the platform's product stock.
  const order = await Order.findOne({ id: request.orderId }).lean();
  const soldFrom = new Map(
    (order?.items || [])
      .filter((item) => item.sellerListingId)
      .map((item) => [Number(item.id), { listingId: item.sellerListingId, sellerId: item.sellerId }]),
  );

  try {
    for (const item of groupedItems.values()) {
      const source = soldFrom.get(item.productId);

      if (source) {
        const duplicate = await SellerInventoryMovement.findOne({
          listing: source.listingId,
          referenceType: 'order',
          referenceNumber: request.returnNumber,
        }).lean();
        if (duplicate) continue;

        const listing = await SellerListing.findOneAndUpdate(
          { _id: source.listingId, seller: source.sellerId },
          { $inc: { stockQuantity: item.quantity } },
          { new: true },
        );

        if (!listing) {
          throw new ApiError(404, `The seller listing for ${item.name} no longer exists. Restock it manually.`);
        }

        await SellerInventoryMovement.create({
          seller: source.sellerId,
          listing: listing._id,
          product: listing.product,
          type: 'sale_restored',
          quantityChange: item.quantity,
          previousQuantity: listing.stockQuantity - item.quantity,
          newQuantity: listing.stockQuantity,
          referenceType: 'order',
          referenceNumber: request.returnNumber,
          note: `Customer return ${request.returnNumber} (order ${request.orderId})`,
          createdBy: req.user?._id || null,
        });
        continue;
      }

      const duplicateMovement = await InventoryMovement.findOne({
        referenceType: 'return',
        referenceId: request._id,
        productId: item.productId,
      }).lean();

      if (duplicateMovement) continue;

      // Atomic increase so concurrent orders are never overwritten.
      const product = await Product.findOneAndUpdate(
        { id: item.productId },
        { $inc: { stockQuantity: item.quantity }, $set: { inStock: true } },
        { new: true },
      );

      if (!product) {
        throw new ApiError(
          404,
          `Product not found while restocking: ${item.name}.`,
        );
      }

      await InventoryMovement.create({
        product: product._id,
        productId: product.id,
        productName: product.name,
        type: 'returned',
        quantity: item.quantity,
        stockBefore: product.stockQuantity - item.quantity,
        stockAfter: product.stockQuantity,
        referenceType: 'return',
        referenceId: request._id,
        referenceNumber: request.returnNumber,
        note: `Stock restocked from return ${request.returnNumber}.`,
      });
    }

    const now = new Date();
    request.status = 'received';
    request.refundStatus = 'pending';
    request.restockStatus = 'completed';
    request.restockedAt = now;
    request.history.push({
      previousStatus: 'approved',
      status: 'received',
      newStatus: 'received',
      note: 'Returned items received and inventory restocked. Refund is pending.',
      at: now,
    });

    await request.save();
  } catch (error) {
    if (request.restockStatus !== 'completed') {
      request.restockStatus = 'not_started';
      await request.save().catch(() => {});
    }
    throw error;
  }

  res.json({
    message: 'Returned items received and inventory restocked successfully. Refund is pending.',
    returnRequest: request,
  });
}

// Admin: record that the refund has been processed.
export async function markRefundRecorded(req, res) {
  const request = await ReturnRequest.findById(req.params.id);

  if (!request) {
    throw new ApiError(404, 'Return request not found.');
  }

  if (request.status !== 'received') {
    throw new ApiError(400, 'Only received returns can be marked as refunded.');
  }

  if (request.refundStatus !== 'pending') {
    throw new ApiError(400, 'This refund is not pending.');
  }

  const reference = String(req.body.reference || '').trim();

  if (!reference) {
    throw new ApiError(400, 'Refund reference is required.');
  }

  const refundMethod = ['cash', 'bank', 'stripe'].includes(req.body.method) ? req.body.method : 'bank';

  const now = new Date();
  request.status = 'refunded';
  request.refundStatus = 'refunded';
  request.refundReference = reference.slice(0, 120);
  request.refundRecordedAt = now;

  request.history.push({
    previousStatus: 'received',
    status: 'refunded',
    newStatus: 'refunded',
    note: `Refund recorded by admin. Reference: ${request.refundReference}`,
    at: now,
  });

  await request.save();

  let accounting = 'recorded';
  try {
    await recordReturnRefundAccounting(request, refundMethod, req.user?._id || null);
  } catch (error) {
    accounting = `not recorded: ${error.message}`;
  }

  res.json({
    message: 'Refund record saved successfully.',
    returnRequest: request,
    accounting,
  });
}

/**
 * Journal entry for a refunded return (the order was delivered and paid, so its
 * revenue was already recognised):
 *   platform items   → Dr 4100 Sales Returns
 *   marketplace items→ Dr 2200 Seller Payables (Store Owner's share) + Dr 4300 commission
 *   Cr cash / bank / Stripe clearing for the refund.
 */
async function recordReturnRefundAccounting(request, method, createdBy) {
  const order = await Order.findOne({ id: request.orderId }).lean();
  const lines = [];
  let total = 0;
  let houseAmount = 0;
  let sellerShare = 0;
  let commission = 0;

  for (const item of request.items) {
    const amount = roundMoney(Number(item.unitPrice || 0) * Number(item.quantity || 0));
    total = roundMoney(total + amount);
    const orderItem = (order?.items || []).find((line) => Number(line.id) === Number(item.productId));

    if (orderItem?.sellerId) {
      const sub = (order.sellerOrders || []).find((so) => sameId(so.sellerId, orderItem.sellerId));
      const rate = Number(sub?.commissionRate || 0);
      const itemCommission = roundMoney((amount * rate) / 100);
      commission = roundMoney(commission + itemCommission);
      sellerShare = roundMoney(sellerShare + amount - itemCommission);
    } else {
      houseAmount = roundMoney(houseAmount + amount);
    }
  }

  if (total <= 0) return null;
  if (houseAmount > 0) lines.push({ accountCode: '4100', debit: houseAmount, credit: 0, description: 'Sales returns' });
  if (sellerShare > 0) lines.push({ accountCode: '2200', debit: sellerShare, credit: 0, description: 'Store Owner share of returned items' });
  if (commission > 0) lines.push({ accountCode: '4300', debit: commission, credit: 0, description: 'Commission on returned items' });
  lines.push({
    accountCode: { cash: '1000', bank: '1010', stripe: '1020' }[method] || '1010',
    debit: 0,
    credit: total,
    description: `Refund ${request.refundReference}`,
  });

  return createAutomaticJournalEntry({
    sourceType: 'customer_refund',
    sourceId: `return:${request.returnNumber}`,
    memo: `Refund for return ${request.returnNumber} (order ${request.orderId})`,
    currency: 'USD',
    date: new Date(),
    createdBy,
    lines,
  });
}
