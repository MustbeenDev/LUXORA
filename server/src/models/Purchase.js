
import mongoose from 'mongoose';

const purchaseItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productId: { type: Number, required: true },
    productName: { type: String, required: true, trim: true },
    productImage: { type: String, default: '' },
    // Supplier's own supply listing (set for Store Owner purchases and when known).
    supplierProduct: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupplierProduct',
      default: null,
    },
    sku: { type: String, trim: true, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    receivedQuantity: { type: Number, default: 0, min: 0 },
    unitCost: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const purchasePaymentSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    paymentMethod: {
      type: String,
      default: 'cash',
      trim: true,
    },

    paidAt: {
      type: Date,
      default: Date.now,
    },

    referenceNumber: {
      type: String,
      trim: true,
      default: '',
    },

    accountName: {
      type: String,
      trim: true,
      default: '',
    },

    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true },
);

const purchaseSchema = new mongoose.Schema(
  {
    purchaseNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
    },

    supplierName: {
      type: String,
      required: true,
      trim: true,
    },

    // Who is buying from the supplier:
    //   platform    → LUXORA admin purchase for the platform's own stock (existing flow)
    //   store_owner → an independent Store Owner restocking their marketplace listings
    buyerType: {
      type: String,
      enum: ['platform', 'store_owner'],
      default: 'platform',
      index: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    buyerName: { type: String, trim: true, default: '' },
    // Store Owner business details shared with the Supplier for this purchase
    // (a snapshot, so later profile changes don't rewrite past orders).
    buyerContact: {
      storeName: { type: String, trim: true, default: '' },
      contactName: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: '' },
    },

    // Supplier-side fulfilment, updated by the Supplier (processing / shipped) and
    // completed when the buyer receives the goods (delivered).
    fulfillmentStatus: {
      type: String,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    fulfillmentHistory: {
      type: [
        {
          _id: false,
          status: String,
          at: { type: Date, default: Date.now },
          note: { type: String, default: '' },
          by: { type: String, default: '' },
        },
      ],
      default: [],
    },

    // Supplier stock reserved for this purchase (Store Owner purchases).
    // Used to restore stock exactly once on cancellation.
    supplierStock: {
      status: {
        type: String,
        enum: ['not_reserved', 'reserved', 'restored'],
        default: 'not_reserved',
      },
      restoredAt: { type: Date, default: null },
    },

    items: {
      type: [purchaseItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: 'A purchase must contain at least one product.',
      },
    },

    subtotal: { type: Number, required: true, min: 0 },
    shippingCost: { type: Number, default: 0, min: 0 },
    otherCost: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, required: true, min: 0 },

    payments: {
      type: [purchasePaymentSchema],
      default: [],
    },

    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partial', 'paid'],
      default: 'unpaid',
    },

    status: {
      type: String,
      enum: [
        'draft',
        'ordered',
        'partially_received',
        'received',
        'cancelled',
      ],
      default: 'ordered',
      index: true,
    },

    orderDate: { type: Date, default: Date.now },
    expectedDate: { type: Date, default: null },
    receivedAt: { type: Date, default: null },

    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

purchaseSchema.index({ supplier: 1, createdAt: -1 });
purchaseSchema.index({ buyer: 1, createdAt: -1 });
purchaseSchema.index({ 'items.supplierProduct': 1 });
purchaseSchema.index({ paymentStatus: 1 });

purchaseSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Purchase', purchaseSchema);
