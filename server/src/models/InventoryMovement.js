
import mongoose from 'mongoose';

const inventoryMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },

    productId: {
      type: Number,
      required: true,
      index: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      required: true,
      enum: [
        'purchase_received',
        'manual_in',
        'manual_out',
        'damaged',
        'returned',
        'adjustment',
        'sale',
        'sale_restored',
      ],
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001,
    },

    stockBefore: {
      type: Number,
      required: true,
      min: 0,
    },

    stockAfter: {
      type: Number,
      required: true,
      min: 0,
    },

    referenceType: {
      type: String,
      enum: ['purchase', 'order', 'manual', 'return', null],
      default: 'manual',
    },

    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    referenceNumber: {
      type: String,
      default: '',
      trim: true,
    },

    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true },
);

inventoryMovementSchema.index({ createdAt: -1 });
inventoryMovementSchema.index({ productId: 1, createdAt: -1 });

inventoryMovementSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('InventoryMovement', inventoryMovementSchema);
