import mongoose from 'mongoose';

/**
 * A product in the shop. The fields match src/data/products.js on the website.
 * `id` is the shop's own number (1, 2, 3…) used in the cart, wishlist and reviews.
 */
const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true }, // web address, e.g. "oak-lounge-chair"
    subtitle: { type: String, trim: true, default: '' },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
costPrice: { type: Number, default: 0, min: 0 },
    oldPrice: { type: Number, default: null },
    image: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    color: { type: String, required: true },
    materials: { type: [String], default: [] },
    finishes: { type: [String], default: [] },
    badge: { type: String, default: null },
    inStock: { type: Boolean, default: true },
    stockQuantity: { type: Number, default: 25, min: 0 },
    // Orders whose stock has already been given back (makes cancellations idempotent).
    restoredOrderIds: { type: [String], default: [], select: false },
    // The Store Owner who chose this product's category (the first store selling it).
    // Hidden from normal reads; see services/categoryOwnershipService.js.
    categorySetBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, select: false },
    size: { type: [Number], default: [] }, // [width, depth, height] in cm — empty = not shown
    weight: { type: Number, default: null }, // kg
    dateAdded: { type: String, required: true }, // "YYYY-MM-DD"
    salesRank: { type: Number, default: 999 }, // 1 = best seller
    offer: {
      enabled: { type: Boolean, default: false },
      title: { type: String, trim: true, default: '' },
      description: { type: String, trim: true, default: '' },
      discountType: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
      discountValue: { type: Number, default: 0, min: 0 },
      startAt: { type: Date, default: null },
      endAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

productSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret._id;
    delete ret.__v;
    delete ret.createdAt;
    delete ret.updatedAt;
    delete ret.restoredOrderIds;
    delete ret.categorySetBy;
    ret.size = ret.size?.length === 3 ? ret.size : null;
    return ret;
  },
});

export default mongoose.model('Product', productSchema);