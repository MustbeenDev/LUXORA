import mongoose from 'mongoose';
import Product from '../models/Product.js';
import SellerListing from '../models/SellerListing.js';
import SellerInventoryMovement from '../models/SellerInventoryMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { assertUsableCategory } from './categoryController.js';
import { categoryOwnerOf, categoryOwnersFor, setCategoryBySeller } from '../services/categoryOwnershipService.js';

const LOCKED_MESSAGE =
  'Another store already sells this product and chose its category, so it can’t be changed.';

/** Adds `categoryLocked` (another store decides this product's category) to listings. */
async function withCategoryLock(listings, sellerId) {
  const owners = await categoryOwnersFor(
    listings.map((listing) => listing.product?._id || listing.product).filter(Boolean),
  );
  return listings.map((listing) => {
    const productId = listing.product?._id || listing.product;
    const owner = productId ? owners.get(String(productId)) : null;
    return {
      ...listing,
      categoryLocked: Boolean(owner) && owner !== String(sellerId),
      categoryOwner: Boolean(owner) && owner === String(sellerId),
    };
  });
}

const roundMoney = (value) =>
  Math.round(Number(value) * 100) / 100;

const getSellerId = (req) => req.user._id;

async function findCatalogProduct(productId) {
  if (
    !productId ||
    (!Number.isInteger(Number(productId)) &&
      !mongoose.isValidObjectId(productId))
  ) {
    throw new ApiError(404, 'Catalog product not found.');
  }

  const numericId = Number(productId);

  const product = Number.isInteger(numericId)
    ? await Product.findOne({ id: numericId })
    : await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, 'Catalog product not found.');
  }

  return product;
}

function validateListing(body) {
  const price = Number(body.price);
  const stockQuantity = Number(body.stockQuantity);
  const sellerSKU = String(body.sellerSKU || '').trim();

  const errors = {};

  if (!Number.isFinite(price) || price <= 0 || price > 100000) {
    errors.price = 'Enter a valid selling price.';
  }

  if (
    !Number.isInteger(stockQuantity) ||
    stockQuantity < 0 ||
    stockQuantity > 100000
  ) {
    errors.stockQuantity = 'Enter a valid stock quantity.';
  }

  if (sellerSKU.length > 60) {
    errors.sellerSKU = 'SKU must be 60 characters or fewer.';
  }

  if (Object.keys(errors).length) {
    throw new ApiError(
      400,
      'Please correct the listing details.',
      errors,
    );
  }

  return {
    price: roundMoney(price),
    stockQuantity,
    sellerSKU,
  };
}

/**
 * The category a Store Owner picks for a listing. It must be an active, approved
 * category; the product's current category (or the listing's current choice) is
 * always accepted, even if it is an older value. Returns '' when none was sent.
 */
async function readCategoryChoice(body, ...currentValues) {
  if (body.category === undefined || body.category === null) return '';

  const slug = String(body.category).trim();
  if (!slug) return '';

  if (slug.length > 80) {
    throw new ApiError(400, 'Please choose a category from the list.', { category: 'Please choose a category from the list.' });
  }

  const current = currentValues.filter(Boolean);
  if (!current.includes(slug)) await assertUsableCategory(slug);

  return slug;
}

/**
 * GET /api/seller/listings
 * Store Owner sees only their own listings.
 */
export async function getMyListings(req, res) {
  const listings = await SellerListing.find({
    seller: getSellerId(req),
  })
    .populate('product')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ listings: await withCategoryLock(listings, getSellerId(req)) });
}

/**
 * GET /api/seller/catalog/:productId/category
 * For the create-listing form: the product's current category, and whether this
 * Store Owner may choose another one (not when another store already decides it).
 */
export async function getCatalogProductCategory(req, res) {
  const product = await findCatalogProduct(req.params.productId);
  const owner = await categoryOwnerOf(product._id);
  const me = String(getSellerId(req));

  res.json({
    productId: product.id,
    category: product.category || '',
    locked: Boolean(owner) && owner !== me,
  });
}

/**
 * POST /api/seller/listings
 * Create a listing for a global catalog product.
 */
export async function createMyListing(req, res) {
  const seller = getSellerId(req);
  const product = await findCatalogProduct(req.body.productId);

  const existing = await SellerListing.findOne({
    seller,
    product: product._id,
  });

  if (existing) {
    throw new ApiError(
      409,
      'You already have a listing for this product.',
    );
  }

  const fields = validateListing(req.body);

  // The Store Owner chooses the category; it is applied when LUXORA approves the
  // listing. If another store already sells this product, its category stays.
  const owner = await categoryOwnerOf(product._id);
  const locked = Boolean(owner) && owner !== String(seller);
  const choice = await readCategoryChoice(req.body, product.category);

  if (locked && choice && choice !== product.category) {
    throw new ApiError(400, LOCKED_MESSAGE, { category: LOCKED_MESSAGE });
  }

  const suggestedCategory = locked ? product.category || '' : choice || product.category || '';

  try {
    const listing = await SellerListing.create({
      ...fields,
      suggestedCategory,
      product: product._id,
      seller,
      status: 'pending',
    });

    if (fields.stockQuantity > 0) {
      await SellerInventoryMovement.create({
        seller,
        listing: listing._id,
        product: product._id,
        type: 'adjustment',
        quantityChange: fields.stockQuantity,
        previousQuantity: 0,
        newQuantity: fields.stockQuantity,
        referenceType: 'manual',
        note: 'Opening stock',
        createdBy: seller,
      });
    }

    const populated = await SellerListing.findById(listing._id)
      .populate('product')
      .lean();

    const [withLock] = await withCategoryLock([populated], seller);
    res.status(201).json({ listing: withLock });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(
        409,
        'You already have a listing for this product.',
      );
    }

    throw error;
  }
}

/**
 * PATCH /api/seller/listings/:id
 * Store Owner can update only their own listing.
 */
export async function updateMyListing(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'Listing not found.');
  }

  const listing = await SellerListing.findOne({
    _id: req.params.id,
    seller: getSellerId(req),
  });

  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  const merged = {
    price: req.body.price ?? listing.price,
    stockQuantity:
      req.body.stockQuantity ?? listing.stockQuantity,
    sellerSKU: req.body.sellerSKU ?? listing.sellerSKU,
  };

  const fields = validateListing(merged);
  const priceChanged = fields.price !== Number(listing.price);
  const previousStock = Number(listing.stockQuantity || 0);

  // Category: the Store Owner decides it, unless another store selling the same
  // product decided first. On an approved listing the change applies right away;
  // otherwise it is applied when LUXORA approves the listing.
  let categoryResult = '';
  let applyCategory = null;
  if (req.body.category !== undefined) {
    const product = await Product.findById(listing.product).select('category').lean();
    const choice = await readCategoryChoice(req.body, product?.category, listing.suggestedCategory);

    if (choice) {
      const owner = await categoryOwnerOf(listing.product);
      const locked = Boolean(owner) && owner !== String(getSellerId(req));

      if (locked) {
        if (choice !== product?.category) {
          throw new ApiError(400, LOCKED_MESSAGE, { category: LOCKED_MESSAGE });
        }
      } else if (listing.status === 'active' && !priceChanged) {
        if (choice !== product?.category) {
          await assertUsableCategory(choice);
          applyCategory = choice;
          categoryResult = 'applied';
        }
      } else if (choice !== listing.suggestedCategory) {
        categoryResult = 'later';
      }

      listing.suggestedCategory = choice;
    }
  }

  // Stock changes are applied only if no order changed the stock meanwhile,
  // and are written to the stock history.
  if (fields.stockQuantity !== previousStock) {
    const result = await SellerListing.updateOne(
      { _id: listing._id, seller: getSellerId(req), stockQuantity: previousStock },
      { $set: { stockQuantity: fields.stockQuantity } },
    );

    if (!result.modifiedCount) {
      throw new ApiError(409, 'Stock changed while you were editing (a new order may have arrived). Please refresh and try again.');
    }

    await SellerInventoryMovement.create({
      seller: getSellerId(req),
      listing: listing._id,
      product: listing.product,
      type: 'adjustment',
      quantityChange: fields.stockQuantity - previousStock,
      previousQuantity: previousStock,
      newQuantity: fields.stockQuantity,
      referenceType: 'manual',
      note: 'Stock changed in listing edit',
      createdBy: getSellerId(req),
    });

    listing.stockQuantity = fields.stockQuantity;
    listing.$ignore('stockQuantity');
  }

  listing.price = fields.price;
  listing.sellerSKU = fields.sellerSKU;

  // Price changes require marketplace reapproval.
  // Stock and SKU changes do not reset approval.
  if (priceChanged) {
    listing.status = 'pending';
  }

  await listing.save();

  if (applyCategory) {
    await setCategoryBySeller(listing.product, applyCategory, getSellerId(req));
  }

  const populated = await SellerListing.findById(listing._id)
    .populate('product')
    .lean();

  let message = 'Listing updated successfully.';
  if (priceChanged) message = 'Listing updated. Price change submitted for approval.';
  else if (categoryResult === 'applied') message = 'Listing updated. The product now shows in your chosen category.';
  else if (categoryResult === 'later') message = 'Listing updated. Your category is applied when LUXORA approves the listing.';

  const [withLock] = await withCategoryLock([populated], getSellerId(req));
  res.json({
    success: true,
    message,
    listing: withLock,
  });
}

/**
 * PATCH /api/seller/listings/:id/status
 * Store Owner can activate or deactivate approved listings.
 */
export async function updateMyListingStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Listing not found.');
  }

  if (!['active', 'inactive'].includes(status)) {
    throw new ApiError(
      400,
      'Status must be active or inactive.',
    );
  }

  const listing = await SellerListing.findOne({
    _id: id,
    seller: getSellerId(req),
  });

  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  // Pending and rejected listings need marketplace approval.
  if (['pending', 'rejected'].includes(listing.status)) {
    throw new ApiError(
      400,
      'This listing must be approved by marketplace administration first.',
    );
  }

  if (status === 'active' && listing.stockQuantity < 1) {
    throw new ApiError(
      400,
      'Add available stock before activating this listing.',
    );
  }

  listing.status = status;
  await listing.save();

  const populated = await SellerListing.findById(listing._id)
    .populate('product')
    .lean();

  res.json({
    success: true,
    message: `Listing ${status} successfully.`,
    listing: populated,
  });
}

/**
 * GET /api/seller/listings/:id
 * Store Owner can view only their own listing.
 */
export async function getMyListingById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'Listing not found.');
  }

  const listing = await SellerListing.findOne({
    _id: req.params.id,
    seller: getSellerId(req),
  })
    .populate('product')
    .lean();

  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  const [withLock] = await withCategoryLock([listing], getSellerId(req));
  res.json({ listing: withLock });
}