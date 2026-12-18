import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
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
    restoredOrderIds: { type: [String], default: [], select: false },
    categorySetBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, select: false },
    size: { type: [Number], default: [] },
    weight: { type: Number, default: null },
    dateAdded: { type: String, required: true },
    salesRank: { type: Number, default: 999 },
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