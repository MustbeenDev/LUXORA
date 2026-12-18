
import mongoose from 'mongoose';

const saleItemSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  },
);

const paymentSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    paymentMethod: {
      type: String,
      enum: ['cash', 'bank', 'card', 'online', 'other'],
      default: 'cash',
      required: true,
    },

    paidAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    referenceNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },

    accountName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },

    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
  },
  {
    _id: true,
  },
);

const supplierSaleSchema = new mongoose.Schema(
  {
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupplierCustomer',
      required: true,
      index: true,
    },

    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    items: {
      type: [saleItemSchema],
      required: true,
      validate: {
        validator: (items) =>
          Array.isArray(items) && items.length > 0,
        message: 'At least one item is required.',
      },
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    total: {
      type: Number,
      required: true,
      min: 0,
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

    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partial', 'paid'],
      default: 'unpaid',
    },

    payments: {
      type: [paymentSchema],
      default: [],
    },

    saleDate: {
      type: Date,
      default: Date.now,
    },

    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },

    status: {
      type: String,
      enum: ['completed', 'cancelled'],
      default: 'completed',
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

// Supplier-wise customer statement queries
supplierSaleSchema.index({
  supplier: 1,
  customer: 1,
  saleDate: -1,
});

// Supplier-wise sales listing
supplierSaleSchema.index({
  supplier: 1,
  status: 1,
  saleDate: -1,
});

export default mongoose.model('SupplierSale', supplierSaleSchema);
