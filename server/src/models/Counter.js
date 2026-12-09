import mongoose from 'mongoose';

/**
 * Running numbers, e.g. the next product id. Numbers are never handed out twice,
 * even after something is deleted.
 */
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });

/** The next number for `name` (1, 2, 3…). */
counterSchema.statics.next = async function next(name) {
  const counter = await this.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return counter.seq;
};

/** Makes sure the counter is at least `value` (used after adding records that already have numbers). */
counterSchema.statics.raiseTo = function raiseTo(name, value) {
  return this.updateOne({ _id: name }, { $max: { seq: value } }, { upsert: true });
};

/** The current number for `name`, or 0. */
counterSchema.statics.current = async function current(name) {
  const counter = await this.findById(name).lean();
  return counter?.seq ?? 0;
};

export default mongoose.model('Counter', counterSchema);