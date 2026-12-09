import mongoose from 'mongoose';

/** A message sent from the Contact page (Admin → Messages). */
const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    topic: { type: String, required: true },
    orderNumber: { type: String, default: '' },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    repliedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

messageSchema.index({ createdAt: -1 });

messageSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.updatedAt;
    return ret;
  },
});

export default mongoose.model('Message', messageSchema);