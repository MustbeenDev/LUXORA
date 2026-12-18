
import mongoose from 'mongoose';

const supplierCustomerSchema = new mongoose.Schema(
  {
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    companyName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 150,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      maxlength: 150,
    },

    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30,
    },

    whatsapp: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30,
    },

    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },

    city: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },

    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },

    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  },
);

// Supplier-wise customer lookup
supplierCustomerSchema.index({
  supplier: 1,
  name: 1,
});

// Supplier-wise active/inactive customer lookup
supplierCustomerSchema.index({
  supplier: 1,
  status: 1,
});

export default mongoose.model(
  'SupplierCustomer',
  supplierCustomerSchema,
);
