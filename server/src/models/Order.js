
import mongoose from 'mongoose';

const { Schema } = mongoose;

const orderItemSchema = new Schema({
  _id: false,
  id: Number,
  catalogProductId: {
    type: Schema.Types.ObjectId,
    ref: 'Product',
    default: null,
  },
  sellerListingId: {
    type: Schema.Types.ObjectId,
    ref: 'SellerListing',
    default: null,
  },
  sellerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  sellerName: {
    type: String,
    default: null,
    trim: true,
  },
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
});

const sellerOrderSchema = new Schema(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sellerName: {
      type: String,
      default: null,
      trim: true,
    },
    sellerOrderNumber: {
      type: String,
      required: true,
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    totals: {
      subtotal: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      shipping: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    status: {
      type: String,
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      default: 'pending',
    },
    amountPaid: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, default: 0, min: 0 },

    // Marketplace settlement figures, fixed when the order is placed.
    commissionRate: { type: Number, default: 0, min: 0 },
    commissionAmount: { type: Number, default: 0, min: 0 },
    sellerEarnings: { type: Number, default: 0, min: 0 },

    history: [
      {
        _id: false,
        status: String,
        at: Date,
        note: String,
      },
    ],
  },
  { timestamps: true },
);

const orderSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
    accessKey: {
      type: String,
      select: false,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    demo: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: () => new Date(),
    },
    updatedAt: {
      type: Date,
      default: null,
    },
    contact: {
      email: String,
      phone: String,
    },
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
    notes: {
      type: String,
      default: '',
    },
    delivery: {
      id: String,
      label: String,
      eta: String,
      cost: Number,
    },
    payment: {
      id: String,
      label: String,
      cardBrand: { type: String, default: null },
      cardLast4: { type: String, default: null },
      walletNumber: { type: String, default: null },
      transactionId: { type: String, default: null },
      paidAt: { type: Date, default: null },
    },
    paymentEntries: {
      type: [
        {
          amount: {
            type: Number,
            required: true,
            min: 0.01,
          },
          method: {
            type: String,
            required: true,
          },
          paidAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    sellerOrders: {
      type: [sellerOrderSchema],
      default: [],
    },

    // Marketplace inventory lifecycle.
    inventory: {
      status: {
        type: String,
        enum: ['not_reserved', 'reserved', 'restored'],
        default: 'not_reserved',
        index: true,
      },
      reservedAt: {
        type: Date,
        default: null,
      },
      restoredAt: {
        type: Date,
        default: null,
      },
      restorationReason: {
        type: String,
        default: null,
        maxlength: 250,
      },
    },

    totals: {
      subtotal: Number,
      discount: Number,
      couponCode: String,
      shipping: Number,
      total: Number,
    },
    status: {
      type: String,
      required: true,
    },
    paymentStatus: {
      type: String,
      required: true,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    balanceDue: {
      type: Number,
      default: 0,
      min: 0,
    },
    history: [
      {
        _id: false,
        status: String,
        at: Date,
        note: String,
      },
    ],
  },
  { versionKey: false },
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'contact.email': 1 });
orderSchema.index({ 'sellerOrders.sellerId': 1 });
orderSchema.index({ 'items.sellerId': 1 });

orderSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret._id;
    delete ret.accessKey;
    delete ret.userId;

    // Internal inventory state must not be exposed publicly.
    delete ret.inventory;

    const sanitizeItems = (items = []) =>
      items.map(({ costPrice, ...item }) => item);

    ret.items = sanitizeItems(ret.items);

    if (Array.isArray(ret.sellerOrders)) {
      ret.sellerOrders = ret.sellerOrders.map((sellerOrder) => {
        const { _id, ...safeSellerOrder } = sellerOrder;
        safeSellerOrder.items = sanitizeItems(safeSellerOrder.items);
        return safeSellerOrder;
      });
    }

    return ret;
  },
});

/** What a customer may see. */
orderSchema.methods.toPublic = function toPublic() {
  const order = this.toJSON();

  order.history = (order.history || []).map(({ status, at }) => ({
    status,
    at,
  }));

  if (Array.isArray(order.sellerOrders)) {
    order.sellerOrders = order.sellerOrders.map(
      ({ commissionRate, commissionAmount, sellerEarnings, ...sellerOrder }) => ({
        ...sellerOrder,
        history: (sellerOrder.history || []).map(({ status, at }) => ({
          status,
          at,
        })),
      }),
    );
  }

  delete order.demo;

  return order;
};

export default mongoose.model('Order', orderSchema);
