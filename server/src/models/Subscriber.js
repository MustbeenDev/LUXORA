import mongoose from 'mongoose';

const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    source: { type: String, default: 'footer' },
    subscribed: { type: Boolean, default: true },
    unsubscribedAt: { type: Date, default: null },
    token: { type: String, required: true, unique: true, select: false },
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