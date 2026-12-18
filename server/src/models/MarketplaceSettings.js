import mongoose from 'mongoose';

const marketplaceSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'marketplace' },

    commissionRate: { type: Number, min: 0, max: 50, default: 0 },

    supplierCustomerVisibility: {
      type: String,
      enum: ['none', 'city', 'shipping'],
      default: 'none',
    },

    requireCategoryApproval: { type: Boolean, default: true },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, versionKey: false },
);

export const MARKETPLACE_DEFAULTS = Object.freeze({
  commissionRate: 0,
  supplierCustomerVisibility: 'none',
  requireCategoryApproval: true,
});

export default mongoose.model('MarketplaceSettings', marketplaceSettingsSchema);
