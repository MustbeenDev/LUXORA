import mongoose from 'mongoose';

/**
 * Product categories shared by the catalog, the shop filters, Supplier products
 * and the admin panel.
 *
 * `slug` is the value stored in Product.category (e.g. "living-room"), so existing
 * products keep working. A slug never changes after the category is created.
 *
 * Admin-created categories are approved immediately. Supplier-created categories
 * start as `pending` and become usable in the catalog once an admin approves them.
 *
 * Categories form a tree up to 3 levels deep (like Daraz):
 *   Home & Living  →  Furniture  →  Sofas
 * `parent` is null for a top-level category. Names must be unique among siblings;
 * slugs are unique everywhere (they are used in links: /category/<slug>).
 * Older categories have no `parent` and simply stay top-level.
 */
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Lower-case name, used to block duplicates such as "Office" and "office".
    // Top level: "office". Sub-category: "<parent id>:office" (unique among siblings).
    nameKey: { type: String, required: true, unique: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    // Optional icon shown in menus (a key from CATEGORY_ICONS in categoryTreeService.js).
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