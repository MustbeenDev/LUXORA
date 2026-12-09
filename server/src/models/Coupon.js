import mongoose from 'mongoose';

/**
 * A discount code from Admin → Coupons.
 * type: 'percent' (value = % off) · 'fixed' (value = amount off) · 'shipping' (free Standard Delivery)
 */
const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, required: true, enum: ['percent', 'fixed', 'shipping'] },
    value: { type: Number, default: 0 },
    minSubtotal: { type: Number, default: 0 }, // cart subtotal needed before the code works
    description: { type: String, default: '' },
    active: { type: Boolean, default: true }, // false = switched off
    expiresAt: { type: String, default: null }, // last day it works, "YYYY-MM-DD" (null = no end date)
    showInCart: { type: Boolean, default: false }, // suggested under the coupon box in the cart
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