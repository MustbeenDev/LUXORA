import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });

counterSchema.statics.next = async function next(name) {
  const counter = await this.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return counter.seq;
};

counterSchema.statics.raiseTo = function raiseTo(name, value) {
  return this.updateOne({ _id: name }, { $max: { seq: value } }, { upsert: true });
};

counterSchema.statics.current = async function current(name) {
  const counter = await this.findById(name).lean();
  return counter?.seq ?? 0;
};

export default mongoose.model('Counter', counterSchema);