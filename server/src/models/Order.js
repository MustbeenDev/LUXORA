import mongoose from 'mongoose';

/**
 * A placed order. The fields match the orders the website shows (src/utils/orders.js).
 * Prices are copied into the order, so later product or coupon changes never alter it.
 */
const { Schema } = mongoose;

const orderSchema = new Schema(
  {
    id: { type: String, required: true, unique: true }, // order number, e.g. "LX-4821937"
    accessKey: { type: String, select: false }, // lets the browser that placed it open it again (guests)
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true }, // signed-in customer
    demo: { type: Boolean, default: false }, // sample order from the admin dashboard
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: null },
    contact: { email: String, phone: String },
    shippingAddress: {
      firstName: String,
      lastName: String,
      address: String,
      apartment: String,
      city: String,
      province: String,
      postalCode: String,
      country: String,
    },
    notes: { type: String, default: '' },
    delivery: { id: String, label: String, eta: String, cost: Number },
    payment: {
      id: String,
      label: String,
      cardBrand: { type: String, default: null },
      cardLast4: { type: String, default: null }, // never the full card number
      walletNumber: { type: String, default: null },
      transactionId: { type: String, default: null }, // from the payment page (LUXORA Pay)
      paidAt: { type: Date, default: null },
    },
    paymentEntries: {
      type: [
        {
          amount: { type: Number, required: true, min: 0.01 },
          method: { type: String, required: true },
          paidAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    items: [
      {
        _id: false,
        id: Number, // product id
        name: String,
        image: String,
        finish: String,
        finishLabel: String,
        quantity: Number,
        price: Number,
        costPrice: { type: Number, default: 0, min: 0 },
        originalPrice: { type: Number, default: null },
        offerDiscount: { type: Number, default: 0 },
        offerTitle: { type: String, default: null },
      },
    ],
    totals: { subtotal: Number, discount: Number, couponCode: String, shipping: Number, total: Number },
    status: { type: String, required: true },
    paymentStatus: { type: String, required: true },
    amountPaid: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, default: 0, min: 0 },
    history: [{ _id: false, status: String, at: Date, note: String }],
  },
  { versionKey: false },
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'contact.email': 1 });

orderSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret._id;
    delete ret.accessKey;
    delete ret.userId;
    if (Array.isArray(ret.items)) {
      ret.items = ret.items.map(({ costPrice, ...item }) => item);
    }
    return ret;
  },
});

/** What a customer may see: everything except the team's notes on status changes. */
orderSchema.methods.toPublic = function toPublic() {
  const order = this.toJSON();
  order.history = order.history.map(({ status, at }) => ({ status, at }));
  delete order.demo;
  return order;
};

export default mongoose.model('Order', orderSchema);