import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * A Supplier's own supply listing ("what I can supply, at what price, how many").
 *
 * This is deliberately separate from:
 *   - Product        → the main LUXORA catalog item customers see.
 *   - SellerListing  → a Store Owner's offer of a catalog Product in the marketplace.
 *
 * An admin reviews each supply product. On approval it can be linked to an existing
 * catalog Product (or a new catalog Product can be created from it). Store Owners can
 * only buy approved, catalog-linked supply products, so stock they receive lands in
 * their SellerListing for that catalog Product.
 */
const supplierProductSchema = new Schema(
  {
    supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },

    name: { type: String, required: true, trim: true, maxlength: 120 },
    sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },

    category: { type: String, required: true, trim: true }, // Category slug
    categoryRef: { type: Schema.Types.ObjectId, ref: 'Category', default: null },

    images: { type: [String], default: [] },

    unitPrice: { type: Number, required: true, min: 0 }, // supply price per unit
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

    // Link to the main catalog (set by an admin on approval).
    catalogProduct: { type: Schema.Types.ObjectId, ref: 'Product', default: null, index: true },
  },
  { timestamps: true },
);

// One SKU per supplier.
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
