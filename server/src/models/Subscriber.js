import mongoose from 'mongoose';

/** A newsletter sign-up (Home page, Blog page or footer). Admin → Subscribers lists them. */
const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    source: { type: String, default: 'footer' }, // where they signed up: 'home' · 'blog' · 'footer'
    subscribed: { type: Boolean, default: true }, // false after they unsubscribe
    unsubscribedAt: { type: Date, default: null },
    token: { type: String, required: true, unique: true, select: false }, // for the unsubscribe link in emails
  },
  { timestamps: true, versionKey: false },
);

subscriberSchema.index({ createdAt: -1 });

subscriberSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.token;
    delete ret.updatedAt;
    return ret;
  },
});

export default mongoose.model('Subscriber', subscriberSchema);