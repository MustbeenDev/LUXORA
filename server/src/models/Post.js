import mongoose from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    excerpt: { type: String, default: '' },
    category: { type: String, required: true },
    author: { type: String, default: '' },
    date: { type: String, required: true },
    image: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    draft: { type: Boolean, default: false },
    products: { type: [Number], default: [] },
    content: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, versionKey: false },
);

postSchema.index({ date: -1 });

postSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret._id;
    delete ret.createdAt;
    delete ret.updatedAt;
    return ret;
  },
});

export default mongoose.model('Post', postSchema);