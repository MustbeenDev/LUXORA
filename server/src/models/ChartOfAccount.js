
import mongoose from 'mongoose';

const { Schema } = mongoose;

const chartOfAccountSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      required: true,
      enum: [
        'asset',
        'liability',
        'equity',
        'revenue',
        'expense',
      ],
    },

    normalBalance: {
      type: String,
      enum: ['debit', 'credit'],
      required: true,
    },

    parentAccount: {
      type: Schema.Types.ObjectId,
      ref: 'ChartOfAccount',
      default: null,
    },

    description: {
      type: String,
      trim: true,
      default: '',
    },

    isSystem: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

chartOfAccountSchema.index({ type: 1, isActive: 1 });

export default mongoose.model(
  'ChartOfAccount',
  chartOfAccountSchema
);
