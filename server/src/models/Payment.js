import mongoose from 'mongoose';

/** A payment attempt linked to an order (the old test gateway, and Stripe Checkout sessions). */
const paymentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    orderId: { type: String, required: true, index: true },
    method: { type: String, enum: ['card', 'jazzcash', 'easypaisa'], default: 'card' },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    status: {
      type: String,
      enum: ['open', 'authenticating', 'waiting', 'paid', 'failed', 'cancelled', 'expired'],
      default: 'open',
      index: true,
    },
    card: {
      brand: { type: String, default: null },
      last4: { type: String, default: null },
    },
    walletNumber: { type: String, default: null },
    stripeSessionId: { type: String, default: null, index: true }, // Stripe Checkout session (cs_test_…)
    failedAttempts: { type: Number, default: 0, min: 0 },
    otpTries: { type: Number, default: 0, min: 0 },
    lastError: { type: String, default: '' },
    expiresAt: { type: Date, required: true },
    requestExpiresAt: { type: Date, default: null },
    transactionId: { type: String, default: null },
    paidAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null },
    events: [{ _id: false, at: { type: Date, default: () => new Date() }, text: String }],
  },
  { timestamps: true },
);

paymentSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Payment', paymentSchema);
