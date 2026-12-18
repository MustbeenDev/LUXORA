import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import SellerListing from '../models/SellerListing.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../services/marketplaceService.js';
import { categoryOwnersFor, setCategoryBySeller } from '../services/categoryOwnershipService.js';

const SELLER_FIELDS =
  'firstName lastName store email accountStatus';

const PRODUCT_FIELDS = 'id name slug image category price';

function getSellerName(seller) {
  if (!seller) return 'Unknown Seller';

  return (
    seller.store?.name ||
    [seller.firstName, seller.lastName].filter(Boolean).join(' ') ||
    'Unknown Seller'
  );
}

// Platform admin: view all seller listings
export async function getAllSellerListings(req, res) {
  const { status, search } = req.query;

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
  );

  const filter = {};

  if (['pending', 'active', 'inactive', 'rejected'].includes(status)) {
    filter.status = status;
  }

  if (search && String(search).trim()) {
    // Escaped: a search such as "(a+)+" must not be run as a regular expression.
    const term = escapeRegex(String(search).trim().slice(0, 60));

    const matchingUsers = await mongoose
      .model('User')
      .find({
        $or: [
          { firstName: { $regex: term, $options: 'i' } },
          { lastName: { $regex: term, $options: 'i' } },
          { 'store.name': { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } },
        ],
      })
      .distinct('_id');

    const matchingProducts = await mongoose
      .model('Product')
      .find({ name: { $regex: term, $options: 'i' } })
      .distinct('_id');

    filter.$or = [
      { seller: { $in: matchingUsers } },
      { product: { $in: matchingProducts } },
      { sellerSKU: { $regex: term, $options: 'i' } },
    ];
  }

  const [listings, total, counts, allFilteredCount] = await Promise.all([
    SellerListing.find(filter)
      .populate('product', PRODUCT_FIELDS)
      .populate('seller', SELLER_FIELDS)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    SellerListing.countDocuments(),

    SellerListing.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),

    SellerListing.countDocuments(filter),
  ]);

  const countMap = {
    total,
    pending: 0,
    active: 0,
    inactive: 0,
    rejected: 0,
  };

  for (const item of counts) {
    if (item._id in countMap && item._id !== 'total') {
      countMap[item._id] = item.count;
    }
  }

  // Which store decides each product's category (read-only for admin).
  const owners = await categoryOwnersFor(listings.map((listing) => listing.product?._id).filter(Boolean));
  const ownerIds = [...new Set([...owners.values()].filter(Boolean))];
  const ownerUsers = ownerIds.length
    ? await mongoose.model('User').find({ _id: { $in: ownerIds } }).select(SELLER_FIELDS).lean()
    : [];
  const ownerNames = new Map(ownerUsers.map((user) => [String(user._id), getSellerName(user)]));

  res.json({
    listings: listings.map((listing) => {
      const owner = listing.product?._id ? owners.get(String(listing.product._id)) : null;
      const sellerId = listing.seller?._id ? String(listing.seller._id) : String(listing.seller || '');
      return {
        ...listing,
        sellerName: getSellerName(listing.seller),
        categoryChosenBy: owner ? ownerNames.get(owner) || 'Store Owner' : null,
        // true: another store already decides this product's category, so this
        // listing's choice will not be used.
        categoryLocked: Boolean(owner) && owner !== sellerId,
      };
    }),
    counts: countMap,
    pagination: {
      page,
      limit,
      total: allFilteredCount,
      pages: Math.ceil(allFilteredCount / limit),
      hasNextPage: page * limit < allFilteredCount,
      hasPreviousPage: page > 1,
    },
  });
}

async function categoryName(slug) {
  if (!slug) return '';
  const category = await Category.findOne({ slug }).select('name').lean();
  return category?.name || slug;
}

async function isUsableCategory(slug) {
  if (!slug) return false;
  return Boolean(await Category.exists({ slug, status: 'active', approvalStatus: 'approved' }));
}

/**
 * Platform admin: approve, reject, or deactivate a listing.
 * PATCH /admin/seller-listings/:id/status  { status }
 *
 * Admin does not choose categories. On approval the Store Owner's chosen category is
 * applied to the catalog product — unless another store already selling the product
 * decides its category (the first store keeps it; see categoryOwnershipService).
 * A `category` sent in the body is ignored.
 */
export async function updateSellerListingStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Seller listing not found.');
  }

  if (!['active', 'inactive', 'rejected'].includes(status)) {
    throw new ApiError(
      400,
      'Status must be active, inactive, or rejected.',
    );
  }

  const listing = await SellerListing.findById(id);
  if (!listing) {
    throw new ApiError(404, 'Seller listing not found.');
  }

  let message = `Seller listing ${status} successfully.`;

  if (status === 'active') {
    const product = await Product.findById(listing.product).select('name category').lean();
    if (!product) {
      throw new ApiError(400, 'This listing’s catalog product no longer exists.');
    }

    // Decided before this listing becomes active, so an existing owner keeps priority.
    const owners = await categoryOwnersFor([product._id]);
    const owner = owners.get(String(product._id));
    const sellerId = String(listing.seller);

    if (!owner || owner === sellerId) {
      const choice = listing.suggestedCategory;
      const usable = choice && choice !== product.category ? await isUsableCategory(choice) : false;
      await setCategoryBySeller(product._id, usable ? choice : null, listing.seller);
      const shown = usable ? choice : product.category;
      listing.suggestedCategory = shown;
      message = `Seller listing approved. “${product.name}” is shown in “${await categoryName(shown)}”.`;
    } else {
      // Another store chose this product's category first; it stays.
      listing.suggestedCategory = product.category;
      message = `Seller listing approved. “${product.name}” stays in “${await categoryName(product.category)}”, chosen by the first store selling it.`;
    }
  }

  listing.status = status;
  await listing.save();

  const updatedListing = await SellerListing.findById(id)
    .populate('product', PRODUCT_FIELDS)
    .populate('seller', SELLER_FIELDS)
    .lean();

  res.json({
    message,
    listing: {
      ...updatedListing,
      sellerName: getSellerName(updatedListing.seller),
    },
  });
}