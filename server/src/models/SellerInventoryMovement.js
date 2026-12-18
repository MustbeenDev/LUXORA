
import mongoose from 'mongoose';

const { Schema } = mongoose;

const sellerInventoryMovementSchema = new Schema(
  {
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    listing: {
      type: Schema.Types.ObjectId,
      ref: 'SellerListing',
      required: true,
      index: true,
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    type: {
      type: String,
      enum: ['adjustment', 'sale', 'sale_restored', 'purchase_received'],
      default: 'adjustment',
      required: true,
    },
    referenceType: {
      type: String,
      enum: ['manual', 'order', 'purchase'],
      default: 'manual',
    },
    referenceNumber: {
      type: String,
      trim: true,
      default: '',
    },
    quantityChange: {
      type: Number,
      required: true,
    },
    previousQuantity: {
      type: Number,
      required: true,
    },
    newQuantity: {
      type: Number,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    // The person who made the change (empty for automatic order movements).
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true },
);

sellerInventoryMovementSchema.index({
  seller: 1,
  createdAt: -1,
});

sellerInventoryMovementSchema.index({
  listing: 1,
  createdAt: -1,
});

export default mongoose.model(
  'SellerInventoryMovement',
  sellerInventoryMovementSchema,
);
