
import mongoose from 'mongoose';
import SellerListing from '../models/SellerListing.js';
import SellerInventoryMovement from '../models/SellerInventoryMovement.js';
import { ApiError } from '../utils/ApiError.js';

const DEFAULT_LOW_STOCK = 5;

function getSellerId(req) {
  const sellerId = req.user?._id;

  if (!sellerId) {
    throw new ApiError(401, 'Authentication required.');
  }

  return sellerId;
}

function getStockStatus(quantity, threshold = DEFAULT_LOW_STOCK) {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= threshold) return 'low_stock';
  return 'in_stock';
}

function validateObjectId(value, message = 'Invalid listing ID.') {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new ApiError(400, message);
  }
}

/**
 * GET /api/seller/inventory
 *
 * Returns only the authenticated seller's inventory.
 */
export async function getMyInventory(req, res) {
  const sellerId = getSellerId(req);

  const threshold = Math.max(
    0,
    Number(req.query.threshold) || DEFAULT_LOW_STOCK,
  );

  const listings = await SellerListing.find({
    seller: sellerId,
  })
    .populate({
      path: 'product',
      select: 'id name slug image category color',
    })
    .sort({ updatedAt: -1 })
    .lean();

  const inventory = listings.map((listing) => {
    const quantity = Number(listing.stockQuantity || 0);

    return {
      listingId: String(listing._id),
      sellerSKU: listing.sellerSKU || '',
      price: Number(listing.price || 0),
      stockQuantity: quantity,
      status: listing.status,
      stockStatus: getStockStatus(quantity, threshold),
      product: listing.product
        ? {
            id: listing.product.id,
            mongoId: String(listing.product._id),
            name: listing.product.name,
            slug: listing.product.slug,
            image: listing.product.image,
            category: listing.product.category,
            color: listing.product.color,
          }
        : null,
      updatedAt: listing.updatedAt,
    };
  });

  const totalListings = inventory.length;

  const totalUnits = inventory.reduce(
    (total, item) => total + item.stockQuantity,
    0,
  );

  const lowStockCount = inventory.filter(
    (item) =>
      item.stockQuantity > 0 &&
      item.stockQuantity <= threshold,
  ).length;

  const outOfStockCount = inventory.filter(
    (item) => item.stockQuantity <= 0,
  ).length;

  res.json({
    summary: {
      totalListings,
      totalUnits,
      lowStockCount,
      outOfStockCount,
      inStockCount: totalListings - outOfStockCount,
    },
    threshold,
    inventory,
  });
}

/**
 * GET /api/seller/inventory/movements
 *
 * Returns only the authenticated seller's inventory movements.
 */
export async function getMyInventoryMovements(req, res) {
  const sellerId = getSellerId(req);

  const page = Math.max(
    1,
    Math.floor(Number(req.query.page) || 1),
  );

  const limit = Math.min(
    100,
    Math.max(1, Math.floor(Number(req.query.limit) || 20)),
  );

  const filter = {
    seller: sellerId,
  };

  if (req.query.listingId) {
    validateObjectId(req.query.listingId);

    filter.listing = req.query.listingId;
  }

  if (req.query.type && req.query.type !== 'adjustment') {
    throw new ApiError(400, 'Invalid movement type.');
  }

  const [movements, total] = await Promise.all([
    SellerInventoryMovement.find(filter)
      .populate({
        path: 'product',
        select: 'id name image category',
      })
      .populate({
        path: 'listing',
        select: 'sellerSKU price stockQuantity',
      })
      .populate({
        path: 'createdBy',
        select: 'firstName lastName',
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    SellerInventoryMovement.countDocuments(filter),
  ]);

  res.json({
    movements,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

/**
 * PATCH /api/seller/inventory/:listingId/adjust
 *
 * Sets the stock quantity of the authenticated seller's own listing.
 * Does not modify the global Product inventory.
 *
 * Request body:
 * {
 *   "newStock": 25,
 *   "note": "Stock count correction"
 * }
 */
export async function adjustMyInventory(req, res) {
  const sellerId = getSellerId(req);
  const { listingId } = req.params;
  const { newStock, note = '' } = req.body;

  validateObjectId(listingId);

  if (
    typeof note !== 'string' ||
    note.length > 250
  ) {
    throw new ApiError(
      400,
      'Note must not exceed 250 characters.',
    );
  }

  if (
    newStock === undefined ||
    newStock === null ||
    newStock === '' ||
    !Number.isSafeInteger(Number(newStock)) ||
    Number(newStock) < 0
  ) {
    throw new ApiError(
      400,
      'Enter a valid non-negative whole stock quantity.',
    );
  }

  const targetStock = Number(newStock);

  const listing = await SellerListing.findOne({
    _id: listingId,
    seller: sellerId,
  });

  if (!listing) {
    throw new ApiError(
      404,
      'Seller listing not found.',
    );
  }

  const previousQuantity = Number(listing.stockQuantity || 0);

  if (targetStock === previousQuantity) {
    throw new ApiError(
      400,
      'Stock quantity is already the same.',
    );
  }

  // Conditional update protects against overwriting a concurrent change.
  const updateResult = await SellerListing.updateOne(
    {
      _id: listing._id,
      seller: sellerId,
      stockQuantity: previousQuantity,
    },
    {
      $set: {
        stockQuantity: targetStock,
      },
    },
  );

  if (updateResult.modifiedCount !== 1) {
    throw new ApiError(
      409,
      'Inventory changed while updating. Please refresh and try again.',
    );
  }

  const movement = await SellerInventoryMovement.create({
    seller: sellerId,
    listing: listing._id,
    product: listing.product,
    type: 'adjustment',
    quantityChange: targetStock - previousQuantity,
    previousQuantity,
    newQuantity: targetStock,
    note: note.trim(),
    createdBy: sellerId,
  });

  res.status(201).json({
    message: 'Seller inventory updated successfully.',
    inventory: {
      listingId: String(listing._id),
      productId: String(listing.product),
      previousQuantity,
      stockQuantity: targetStock,
      quantityChange: targetStock - previousQuantity,
      stockStatus: getStockStatus(targetStock),
    },
    movement,
  });
}
