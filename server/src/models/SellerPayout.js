import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * A settlement paid by the platform to a Store Owner for their marketplace earnings.
 * Recorded by a platform admin; the Store Owner sees it in Earnings & Payouts.
 */
const sellerPayoutSchema = new Schema(
  {
    payoutNumber: { type: String, required: true, unique: true },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    method: { type: String, enum: ['bank', 'cash', 'transfer'], default: 'bank' },
    reference: { type: String, trim: true, maxlength: 100, default: '' },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    paidAt: { type: Date, default: Date.now },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

sellerPayoutSchema.index({ seller: 1, paidAt: -1 });

sellerPayoutSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('SellerPayout', sellerPayoutSchema);
