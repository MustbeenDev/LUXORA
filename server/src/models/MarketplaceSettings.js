import mongoose from 'mongoose';

/**
 * Marketplace rules (Admin → Marketplace Settings). One document with _id "marketplace".
 * Kept separate from the store Settings document, which Admin → Settings replaces
 * or resets as a whole.
 */
const marketplaceSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'marketplace' },

    // Platform commission taken from each Store Owner's item subtotal (percent, 0–50).
    commissionRate: { type: Number, min: 0, max: 50, default: 0 },

    // Final-customer data Suppliers may see in marketplace demand reports:
    //   none     → no customer data (default)
    //   city     → city and country only
    //   shipping → recipient name and shipping address (e.g. drop-shipping);
    //              never email, phone, account or payment details.
    supplierCustomerVisibility: {
      type: String,
      enum: ['none', 'city', 'shipping'],
      default: 'none',
    },

    // Supplier-created categories wait for admin approval before they can be used
    // for catalog products (supplier products may use them while pending).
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
