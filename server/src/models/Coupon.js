import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, required: true, enum: ['percent', 'fixed', 'shipping'] },
    value: { type: Number, default: 0 },
    minSubtotal: { type: Number, default: 0 },
    description: { type: String, default: '' },
    active: { type: Boolean, default: true },
    expiresAt: { type: String, default: null },
    showInCart: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

couponSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret._id;
    delete ret.createdAt;
    delete ret.updatedAt;
    return ret;
  },
});

export default mongoose.model('Coupon', couponSchema);