
import mongoose from 'mongoose';

const purchaseItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productId: { type: Number, required: true },
    productName: { type: String, required: true, trim: true },
    productImage: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    receivedQuantity: { type: Number, default: 0, min: 0 },
    unitCost: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const purchasePaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    paymentMethod: { type: String, default: 'cash' },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const purchaseSchema = new mongoose.Schema(
  {
    purchaseNumber: { type: String, required: true, unique: true, trim: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true, trim: true },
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
    payments: { type: [purchasePaymentSchema], default: [] },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partial', 'paid'],
      default: 'unpaid',
    },
    status: {
      type: String,
      enum: ['draft', 'ordered', 'partially_received', 'received', 'cancelled'],
      default: 'ordered',
      index: true,
    },
    orderDate: { type: Date, default: Date.now },
    expectedDate: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    notes: { type: String, trim: true, default: '', maxlength: 1000 },
  },
  { timestamps: true },
);

purchaseSchema.index({ supplier: 1, createdAt: -1 });
purchaseSchema.index({ purchaseNumber: 1 });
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
