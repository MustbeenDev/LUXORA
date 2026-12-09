import mongoose from 'mongoose';

const { Schema } = mongoose;

const returnRequestSchema = new Schema(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
    },
    orderId: {
      type: String,
      required: true,
      index: true,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    items: [
      {
        _id: false,
        productId: { type: Number, required: true },
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
        reason: { type: String, default: '' },
      },
    ],
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['requested', 'approved', 'rejected', 'received', 'refunded'],
      default: 'requested',
      index: true,
    },
    refundStatus: {
      type: String,
      enum: ['not_requested', 'pending', 'refunded'],
      default: 'not_requested',
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    adminNote: {
      type: String,
      default: '',
      maxlength: 500,
    },
    refundReference: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    refundRecordedAt: {
      type: Date,
      default: null,
    },
    restockStatus: {
      type: String,
      enum: ['not_started', 'restocking', 'completed'],
      default: 'not_started',
    },
    restockedAt: {
      type: Date,
      default: null,
    },
    history: [
      {
        _id: false,
        previousStatus: String,
        status: String,
        newStatus: String,
        note: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

returnRequestSchema.index({ createdAt: -1 });

export default mongoose.model('ReturnRequest', returnRequestSchema);
