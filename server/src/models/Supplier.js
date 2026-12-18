
import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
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

    contactPerson: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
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

    website: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },

    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: 250,
    },

    city: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },

    province: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },

    country: {
      type: String,
      trim: true,
      default: 'Pakistan',
      maxlength: 80,
    },

    taxId: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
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
      index: true,
    },
    userId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User',
  unique: true,
  sparse: true,
},
  },
  { timestamps: true },
);

supplierSchema.index({ name: 1 });
supplierSchema.index({ email: 1 });

supplierSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Supplier', supplierSchema);
