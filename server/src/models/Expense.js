
import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    expenseNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Shipping',
        'Marketing',
        'Salary',
        'Packaging',
        'Rent & Utilities',
        'Office',
        'Maintenance',
        'Other',
      ],
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Card', 'Bank Transfer', 'Other'],
      default: 'Cash',
    },
    expenseDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['paid', 'pending'],
      default: 'paid',
    },
  },
  { timestamps: true },
);

expenseSchema.index({ category: 1, expenseDate: -1 });

export default mongoose.model('Expense', expenseSchema);
