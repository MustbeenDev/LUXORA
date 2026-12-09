
import mongoose from 'mongoose';

const financialAccountSchema = new mongoose.Schema(
  {
    accountName: {
      type: String,
      required: true,
      trim: true,
    },

    provider: {
      type: String,
      required: true,
      trim: true,
    },

    accountType: {
      type: String,
      enum: ['bank', 'gateway', 'cash', 'other'],
      required: true,
    },

    accountHolder: {
      type: String,
      trim: true,
      default: '',
    },

    accountReference: {
      type: String,
      trim: true,
      default: '',
    },

    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: '',
    },

    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  { timestamps: true },
);

export default mongoose.model('FinancialAccount', financialAccountSchema);
