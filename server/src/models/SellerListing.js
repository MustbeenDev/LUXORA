import mongoose from 'mongoose';

const { Schema } = mongoose;

const sellerListingSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerSKU: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    costPrice: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },

    suggestedCategory: {
      type: String,
      trim: true,
      default: '',
    },

    restoredOrderIds: {
      type: [String],
      default: [],
      select: false,
    },

    status: {
      type: String,
      enum: ['active', 'inactive', 'pending', 'rejected'],
      default: 'pending',
      index: true,
    },
    offer: {
      enabled: { type: Boolean, default: false },
      title: { type: String, trim: true, default: '' },
      discountType: {
        type: String,
        enum: ['percentage', 'fixed'],
        default: 'percentage',
      },
      discountValue: {
        type: Number,
        default: 0,
        min: 0,
      },
      startAt: { type: Date, default: null },
      endAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

sellerListingSchema.index(
  { product: 1, seller: 1 },
  { unique: true },
);

sellerListingSchema.index({ seller: 1, status: 1 });

export default mongoose.model('SellerListing', sellerListingSchema);