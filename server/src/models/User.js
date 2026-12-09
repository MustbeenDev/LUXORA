import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const PASSWORD_ROUNDS = 12;

/** Turns `_id` into `id` and removes private fields whenever a document is sent as JSON. */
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
    firstName: { type: String, required: true, trim: true, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, trim: true, default: '' },
    gender: { type: String, enum: ['Male', 'Female', 'Other', 'Prefer not to say'], default: 'Prefer not to say' },
    bio: { type: String, trim: true, maxlength: 300, default: '' },
    jobTitle: { type: String, trim: true, maxlength: 80, default: '' },
    profilePicture: { type: String, default: '' },
    // Never sent to the browser, and only loaded when asked for with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    // Logins made before this time stop working (set when the password changes).
    passwordChangedAt: { type: Date, select: false },
    // "Forgot password?": a hash of the emailed link's token (never the token itself), when it stops
    // working, and when the last link was sent (at most one email a minute).
    resetTokenHash: { type: String, select: false, index: { sparse: true } },
    resetTokenExpires: { type: Date, select: false },
    resetEmailSentAt: { type: Date, select: false },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    addresses: { type: [addressSchema], default: [] },
  },
  { timestamps: true },
);
userSchema.set('toJSON', { transform: toPublic });

/** Stores a bcrypt hash of the password — the password itself is never saved. */
userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, PASSWORD_ROUNDS);
  this.passwordChangedAt = new Date();
};

/** Needs the hash: load the user with .select('+passwordHash'). */
userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

export default mongoose.model('User', userSchema);