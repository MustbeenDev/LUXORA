
import Product from '../models/Product.js';
import SellerListing from '../models/SellerListing.js';
import { ApiError } from '../utils/ApiError.js';
import { getSuspendedSellerIds } from '../services/marketplaceService.js';

const PRODUCT_FIELDS =
  'id name slug description image category color materials finishes';

const SELLER_FIELDS = 'firstName lastName store';

function formatSeller(listing) {
  const seller = listing.seller;

  const storeName = seller?.store?.name;
  const personalName = [seller?.firstName, seller?.lastName]
    .filter(Boolean)
    .join(' ');

  const sellerName = storeName || personalName || 'Marketplace Seller';

  return {
    listingId: String(listing._id),
    sellerId: seller?._id ? String(seller._id) : null,
    sellerName,
    seller: seller
      ? {
          id: String(seller._id),
          name: sellerName,
        }
      : null,
    price: Number(listing.price),
    stockQuantity: Number(listing.stockQuantity),
    offer: listing.offer || {
      enabled: false,
      title: '',
      discountType: 'percentage',
      discountValue: 0,
      startAt: null,
      endAt: null,
    },
  };
}

async function getActiveListings(productIds) {
  const suspended = await getSuspendedSellerIds();

  return SellerListing.find({
    product: { $in: productIds },
    status: 'active',
    stockQuantity: { $gt: 0 },
    seller: { $nin: suspended },
  })
    .select('product seller price stockQuantity sellerSKU offer')
    .populate('seller', SELLER_FIELDS)
    .sort({ price: 1, createdAt: 1 })
    .lean();
}

/**
 * GET /api/marketplace/products
 *
 * Public marketplace catalog.
 * Only products with at least one active seller listing are returned.
 */
export async function getMarketplaceProducts(req, res) {
  const products = await Product.find({})
    .select(PRODUCT_FIELDS)
    .sort({ createdAt: -1 })
    .lean();

  if (!products.length) {
    res.set('Cache-Control', 'no-store');
    return res.json({ products: [] });
  }

  const productIds = products.map((product) => product._id);
  const listings = await getActiveListings(productIds);

  const listingsByProduct = new Map();

  for (const listing of listings) {
    const productKey = String(listing.product);

    if (!listingsByProduct.has(productKey)) {
      listingsByProduct.set(productKey, []);
    }

    listingsByProduct.get(productKey).push(formatSeller(listing));
  }

  const result = products
    .map((product) => ({
      ...product,
      sellers: listingsByProduct.get(String(product._id)) || [],
    }))
    .filter((product) => product.sellers.length > 0);

  res.set('Cache-Control', 'no-store');

  return res.json({
    products: result,
    total: result.length,
  });
}

/**
 * GET /api/marketplace/products/:id
 *
 * Public product details with all available seller offers.
 */
export async function getMarketplaceProductById(req, res) {
  const productId = Number(req.params.id);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    throw new ApiError(400, 'Invalid product ID.');
  }

  const product = await Product.findOne({ id: productId })
    .select(PRODUCT_FIELDS)
    .lean();

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const listings = await getActiveListings([product._id]);

  const sellers = listings.map(formatSeller);

  res.set('Cache-Control', 'no-store');

  return res.json({
    product: {
      ...product,
      sellers,
    },
  });
}
