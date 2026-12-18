
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const PASSWORD_ROUNDS = 12;

function toPublic(_doc, ret) {
  ret.id = String(ret._id);
  delete ret._id;
  delete ret.__v;
  delete ret.passwordHash;
  delete ret.passwordChangedAt;
  delete ret.resetTokenHash;
  delete ret.resetTokenExpires;
  delete ret.resetEmailSentAt;
  return ret;
}

const addressSchema = new mongoose.Schema({
  label: { type: String, trim: true, default: 'Home' },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  country: { type: String, required: true, trim: true, default: 'PK' },
  address: { type: String, required: true, trim: true },
  apartment: { type: String, trim: true, default: '' },
  city: { type: String, required: true, trim: true },
  province: { type: String, required: true, trim: true },
  postalCode: { type: String, trim: true, default: '' },
  isDefault: { type: Boolean, default: false },
});

addressSchema.set('toJSON', { transform: toPublic });

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: { type: String, trim: true, default: '' },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
      default: 'Prefer not to say',
    },
    bio: { type: String, trim: true, maxlength: 300, default: '' },
    jobTitle: { type: String, trim: true, maxlength: 80, default: '' },
    profilePicture: { type: String, default: '' },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
      select: false,
    },
    resetTokenHash: {
      type: String,
      select: false,
      index: { sparse: true },
    },
    resetTokenExpires: {
      type: Date,
      select: false,
    },
    resetEmailSentAt: {
      type: Date,
      select: false,
    },

    // admin / super_admin = platform administrators (full LUXORA admin panel access).
    //   Existing "admin" accounts keep working and now see all marketplace data.
    // seller = independent Store Owner (Seller Portal only).
    // supplier = Supplier Portal only (linked to a Supplier record).
    role: {
      type: String,
      enum: ['customer', 'seller', 'admin', 'super_admin', 'supplier'],
      default: 'customer',
      index: true,
    },

    // Platform admins can suspend a Store Owner. Suspended sellers can't sign in
    // to the Seller Portal and their listings disappear from the shop.
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true,
    },
    suspendedReason: { type: String, trim: true, maxlength: 300, default: '' },

    // Store Owner public / business profile (shown to customers and, for
    // supply purchases, to the Supplier who is selling to this store).
    store: {
      name: { type: String, trim: true, maxlength: 80, default: '' },
      description: { type: String, trim: true, maxlength: 500, default: '' },
      businessEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
      businessPhone: { type: String, trim: true, maxlength: 30, default: '' },
      address: { type: String, trim: true, maxlength: 200, default: '' },
      city: { type: String, trim: true, maxlength: 80, default: '' },
      country: { type: String, trim: true, maxlength: 80, default: '' },
      taxId: { type: String, trim: true, maxlength: 80, default: '' },
    },

    // Used only by supplier accounts
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      index: true,
    },

    addresses: {
      type: [addressSchema],
      default: [],
    },
  },
  { timestamps: true },
);

userSchema.set('toJSON', { transform: toPublic });

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, PASSWORD_ROUNDS);
  this.passwordChangedAt = new Date();
};

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

export default mongoose.model('User', userSchema);
