import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    announcement: {
      shipping: { type: String, default: '' },
      slogan: { type: String, default: '' },
    },
    delivery: {
      freeOver: { type: Number, required: true },
      standardRate: { type: Number, required: true },
      expressRate: { type: Number, required: true },
      returnDays: { type: Number, required: true },
    },
    contact: {
      phone: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      email: { type: String, default: '' },
      hours: { type: String, default: '' },
      replyTime: { type: String, default: '' },
      address: { type: [String], default: [] },
    },
    logo: { type: String, default: '' },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('Settings', settingsSchema);
