import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    nameKey: { type: String, required: true, unique: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    icon: { type: String, trim: true, maxlength: 40, default: '' },
    slug: { type: String, required: true, unique: true, trim: true, maxlength: 70 },
    description: { type: String, trim: true, maxlength: 300, default: '' },

    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'approved',
      index: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 300, default: '' },

    createdByRole: {
      type: String,
      enum: ['system', 'admin', 'supplier'],
      default: 'admin',
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null, index: true },

    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    sortOrder: { type: Number, default: 100 },
  },
  { timestamps: true },
);

categorySchema.index({ approvalStatus: 1, status: 1, sortOrder: 1, name: 1 });

categorySchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.nameKey;
    return ret;
  },
});

export default mongoose.model('Category', categorySchema);