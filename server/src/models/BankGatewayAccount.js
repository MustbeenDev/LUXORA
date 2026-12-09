
import mongoose from 'mongoose';

const bankGatewayAccountSchema = new mongoose.Schema(
  {
    accountName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['bank', 'gateway'],
      required: true,
    },
    provider: {
      type: String,
      required: true,
      trim: true,
    },
    bankName: {
      type: String,
      trim: true,
      default: '',
    },
    accountHolder: {
      type: String,
      trim: true,
      default: '',
    },
    accountType: {
      type: String,
      enum: ['current', 'savings', 'business', 'merchant', 'other'],
      default: 'other',
    },
    lastFourDigits: {
      type: String,
      default: '',
      match: [/^\d{0,4}$/, 'Enter only the last four digits'],
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
    },
    environment: {
      type: String,
      enum: ['test', 'not_applicable'],
      default: 'not_applicable',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true },
);

export default mongoose.model(
  'BankGatewayAccount',
  bankGatewayAccountSchema,
);
