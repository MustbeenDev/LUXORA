import mongoose from 'mongoose';
import Product from '../models/Product.js';
import SellerListing from '../models/SellerListing.js';

function toObjectIds(ids) {
  return [...new Set(ids.map(String))]
    .filter((id) => mongoose.isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));
}

export async function categoryOwnersFor(productIds) {
  const ids = toObjectIds(productIds);
  const owners = new Map(ids.map((id) => [String(id), null]));
  if (!ids.length) return owners;

  const [products, activeListings] = await Promise.all([
    Product.find({ _id: { $in: ids } }).select('+categorySetBy').lean(),
    SellerListing.find({ product: { $in: ids }, status: { $in: ['active', 'pending'] } })
      .select('product seller status createdAt')
      .sort({ createdAt: 1, _id: 1 })
      .lean(),
  ]);

  const active = new Map();
  const selling = new Map();
  for (const listing of activeListings) {
    const key = String(listing.product);
    const seller = String(listing.seller);
    if (!selling.has(key)) selling.set(key, new Set());
    selling.get(key).add(seller);
    if (listing.status === 'active') {
      if (!active.has(key)) active.set(key, []);
      active.get(key).push(seller);
    }
  }

  for (const product of products) {
    const key = String(product._id);
    const recorded = product.categorySetBy ? String(product.categorySetBy) : null;

    if (recorded && selling.get(key)?.has(recorded)) owners.set(key, recorded);
    else owners.set(key, active.get(key)?.[0] || null);
  }

  return owners;
}

export async function categoryOwnerOf(productId) {
  const owners = await categoryOwnersFor([productId]);
  return owners.get(String(productId)) || null;
}

export async function setCategoryBySeller(productId, category, sellerId) {
  const product = await Product.findById(productId).select('category').lean();
  if (!product) return false;

  const update = { categorySetBy: sellerId };
  if (category) update.category = category;

  await Product.updateOne({ _id: productId }, { $set: update });
  return Boolean(category) && category !== product.category;
}