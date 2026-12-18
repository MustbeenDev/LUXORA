/**
 * Order stock handling for both inventory sources:
 *   - SellerListing.stockQuantity → a Store Owner's marketplace stock
 *   - Product.stockQuantity       → the platform's own (house) catalog stock
 *
 * Stock is reserved atomically when an order is placed (a conditional $inc that only
 * succeeds while enough stock is left, so two simultaneous orders can't oversell) and
 * restored exactly once when the order is cancelled.
 */
import mongoose from 'mongoose';
import InventoryMovement from '../models/InventoryMovement.js';
import Product from '../models/Product.js';
import SellerInventoryMovement from '../models/SellerInventoryMovement.js';
import SellerListing from '../models/SellerListing.js';
import { ApiError } from '../utils/ApiError.js';
import { text } from '../utils/validate.js';

/** Combines repeated lines. Marketplace lines group by listing, house lines by product id. */
export function getStockEntries(items = []) {
  const listings = new Map();
  const products = new Map();

  for (const item of items) {
    const quantity = Number(item.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new ApiError(400, 'Invalid product quantity.');
    }

    if (item.sellerListingId) {
      const listingId = String(item.sellerListingId);
      const sellerId = String(item.sellerId || '');

      if (!mongoose.isValidObjectId(listingId) || !mongoose.isValidObjectId(sellerId)) {
        throw new ApiError(400, 'A marketplace listing has invalid seller information.');
      }

      const key = `${listingId}:${sellerId}`;
      const existing = listings.get(key);
      if (existing) existing.quantity += quantity;
      else listings.set(key, { listingId, sellerId, quantity, productName: item.name });
      continue;
    }

    if (item.sellerId) {
      throw new ApiError(400, 'A marketplace product is missing its listing ID.');
    }

    const productId = Number(item.id);
    if (!Number.isInteger(productId)) continue;

    const existing = products.get(productId);
    if (existing) existing.quantity += quantity;
    else products.set(productId, { productId, quantity, productName: item.name });
  }

  return { listings: [...listings.values()], products: [...products.values()] };
}

async function giveBackListing(entry) {
  await SellerListing.updateOne(
    { _id: entry.listingId, seller: entry.sellerId },
    { $inc: { stockQuantity: entry.quantity } },
  );
}

async function giveBackProduct(entry) {
  await Product.updateOne(
    { id: entry.productId },
    { $inc: { stockQuantity: entry.quantity }, $set: { inStock: true } },
  );
}

/**
 * Reserves stock for every line. If any line can't be reserved, the lines that were
 * already reserved are given back and a 409 is thrown.
 * Returns the order's `inventory` sub-document plus the reservation details.
 */
export async function reserveOrderInventory(items = []) {
  const { listings, products } = getStockEntries(items);
  const reserved = { listings: [], products: [] };

  try {
    for (const entry of listings) {
      const listing = await SellerListing.findOneAndUpdate(
        {
          _id: entry.listingId,
          seller: entry.sellerId,
          status: 'active',
          stockQuantity: { $gte: entry.quantity },
        },
        { $inc: { stockQuantity: -entry.quantity } },
        { new: true },
      );

      if (!listing) {
        throw new ApiError(
          409,
          'A product is no longer available in the requested quantity. Please refresh your cart.',
        );
      }

      reserved.listings.push({ ...entry, stockAfter: listing.stockQuantity, product: listing.product });
    }

    for (const entry of products) {
      const product = await Product.findOneAndUpdate(
        { id: entry.productId, stockQuantity: { $gte: entry.quantity } },
        { $inc: { stockQuantity: -entry.quantity } },
        { new: true },
      );

      if (!product) {
        throw new ApiError(
          409,
          'A product is no longer available in the requested quantity. Please refresh your cart.',
        );
      }

      if (product.stockQuantity <= 0) {
        await Product.updateOne({ _id: product._id, stockQuantity: { $lte: 0 } }, { $set: { inStock: false } });
      }

      reserved.products.push({
        ...entry,
        mongoId: product._id,
        productName: product.name,
        stockAfter: product.stockQuantity,
      });
    }
  } catch (error) {
    let rollbackError = null;

    for (const entry of [...reserved.listings].reverse()) {
      try {
        await giveBackListing(entry);
      } catch (failure) {
        rollbackError = failure;
      }
    }

    for (const entry of [...reserved.products].reverse()) {
      try {
        await giveBackProduct(entry);
      } catch (failure) {
        rollbackError = failure;
      }
    }

    if (rollbackError) {
      throw new Error(
        `Inventory reservation failed and rollback needs attention: ${rollbackError.message}`,
        { cause: error },
      );
    }

    throw error;
  }

  const anything = reserved.listings.length + reserved.products.length > 0;

  return {
    inventory: {
      status: anything ? 'reserved' : 'not_reserved',
      reservedAt: anything ? new Date() : null,
      restoredAt: null,
      restorationReason: null,
    },
    reserved,
  };
}

/** Gives back a reservation made by reserveOrderInventory (used when saving the order fails). */
export async function releaseReservation(reserved) {
  for (const entry of reserved?.listings || []) await giveBackListing(entry);
  for (const entry of reserved?.products || []) await giveBackProduct(entry);
}

/** Writes stock-history rows for a placed order. Never throws (history must not block a sale). */
export async function logOrderSaleMovements(order, reserved) {
  try {
    const sellerRows = (reserved?.listings || []).map((entry) => ({
      seller: entry.sellerId,
      listing: entry.listingId,
      product: entry.product,
      type: 'sale',
      quantityChange: -entry.quantity,
      previousQuantity: entry.stockAfter + entry.quantity,
      newQuantity: entry.stockAfter,
      referenceType: 'order',
      referenceNumber: order.id,
      note: `Sold in order ${order.id}`,
      createdBy: null,
    }));

    const productRows = (reserved?.products || []).map((entry) => ({
      product: entry.mongoId,
      productId: entry.productId,
      productName: entry.productName,
      type: 'sale',
      quantity: entry.quantity,
      stockBefore: entry.stockAfter + entry.quantity,
      stockAfter: entry.stockAfter,
      referenceType: 'order',
      referenceId: order._id,
      referenceNumber: order.id,
      note: `Sold in order ${order.id}`,
    }));

    if (sellerRows.length) await SellerInventoryMovement.insertMany(sellerRows);
    if (productRows.length) await InventoryMovement.insertMany(productRows);
  } catch (error) {
    console.error(`⚠️  Could not record stock history for order ${order?.id}: ${error.message}`);
  }
}

/**
 * Restores reserved stock once. Each listing / product remembers the order ids it has
 * already restored, so a retry after a crash continues where it stopped and never
 * adds stock twice. Returns true when this call finished the restoration.
 */
export async function restoreOrderInventory(order, reason = 'Order cancelled') {
  const OrderModel = mongoose.model('Order');

  if (order.inventory?.status !== 'reserved') {
    return false;
  }

  const restorationReason = text(reason).slice(0, 250);
  const orderKey = String(order.id || '');

  if (!orderKey) {
    throw new Error('Cannot restore inventory without an order ID.');
  }

  const { listings, products } = getStockEntries(order.items || []);

  for (const entry of listings) {
    const listing = await SellerListing.findOneAndUpdate(
      { _id: entry.listingId, seller: entry.sellerId, restoredOrderIds: { $ne: orderKey } },
      { $inc: { stockQuantity: entry.quantity }, $addToSet: { restoredOrderIds: orderKey } },
      { new: true },
    );

    if (listing) {
      await SellerInventoryMovement.create({
        seller: entry.sellerId,
        listing: entry.listingId,
        product: listing.product,
        type: 'sale_restored',
        quantityChange: entry.quantity,
        previousQuantity: listing.stockQuantity - entry.quantity,
        newQuantity: listing.stockQuantity,
        referenceType: 'order',
        referenceNumber: orderKey,
        note: `Stock returned: ${restorationReason}`,
      }).catch(() => {});
      continue;
    }

    const existing = await SellerListing.findOne({ _id: entry.listingId, seller: entry.sellerId })
      .select('+restoredOrderIds');

    if (!existing) {
      throw new Error(`Could not restore inventory for listing ${entry.listingId}.`);
    }

    if (!(existing.restoredOrderIds || []).includes(orderKey)) {
      throw new Error(`Inventory restoration was not applied for listing ${entry.listingId}.`);
    }
  }

  for (const entry of products) {
    const product = await Product.findOneAndUpdate(
      { id: entry.productId, restoredOrderIds: { $ne: orderKey } },
      {
        $inc: { stockQuantity: entry.quantity },
        $addToSet: { restoredOrderIds: orderKey },
        $set: { inStock: true },
      },
      { new: true },
    );

    if (product) {
      await InventoryMovement.create({
        product: product._id,
        productId: product.id,
        productName: product.name,
        type: 'sale_restored',
        quantity: entry.quantity,
        stockBefore: product.stockQuantity - entry.quantity,
        stockAfter: product.stockQuantity,
        referenceType: 'order',
        referenceId: order._id,
        referenceNumber: orderKey,
        note: `Stock returned: ${restorationReason}`,
      }).catch(() => {});
      continue;
    }

    const existing = await Product.findOne({ id: entry.productId }).select('+restoredOrderIds');

    // A deleted product has nowhere to return stock to; record it and move on.
    if (!existing) continue;

    if (!(existing.restoredOrderIds || []).includes(orderKey)) {
      throw new Error(`Inventory restoration was not applied for product ${entry.productId}.`);
    }
  }

  const now = new Date();
  const claim = await OrderModel.updateOne(
    { _id: order._id, 'inventory.status': 'reserved' },
    {
      $set: {
        'inventory.status': 'restored',
        'inventory.restoredAt': now,
        'inventory.restorationReason': restorationReason,
      },
    },
  );

  if (!claim.modifiedCount) {
    const latest = await OrderModel.findById(order._id).select('inventory.status');
    if (latest?.inventory?.status !== 'restored') {
      throw new Error('Inventory was restored, but the order status could not be finalized. Retry the restoration.');
    }
  }

  order.inventory.status = 'restored';
  order.inventory.restoredAt = now;
  order.inventory.restorationReason = restorationReason;

  return true;
}
