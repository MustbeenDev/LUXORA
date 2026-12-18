import mongoose from 'mongoose';

const { Schema } = mongoose;

const supplierProductSchema = new Schema(
  {
    supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },

    name: { type: String, required: true, trim: true, maxlength: 120 },
    sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },

    category: { type: String, required: true, trim: true },
    categoryRef: { type: Schema.Types.ObjectId, ref: 'Category', default: null },

    images: { type: [String], default: [] },

    unitPrice: { type: Number, required: true, min: 0 },
    availableQuantity: { type: Number, required: true, min: 0, default: 0 },
    minOrderQuantity: { type: Number, min: 1, default: 1 },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'inactive'],
      default: 'pending',
      index: true,
    },
    reviewNote: { type: String, trim: true, maxlength: 300, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },

    catalogProduct: { type: Schema.Types.ObjectId, ref: 'Product', default: null, index: true },
  },
  { timestamps: true },
);

supplierProductSchema.index({ supplier: 1, sku: 1 }, { unique: true });
supplierProductSchema.index({ status: 1, catalogProduct: 1 });

supplierProductSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('SupplierProduct', supplierProductSchema);
