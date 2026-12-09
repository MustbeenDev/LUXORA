import mongoose from 'mongoose';

/**
 * A blog article (Admin → Blog). The fields match src/data/blogPosts.js on the website.
 * `content` is a list of blocks: 'paragraph', { heading }, { list, ordered }, { quote } or { tip }.
 */
const postSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true }, // web address: /blog/<slug>
    title: { type: String, required: true },
    excerpt: { type: String, default: '' },
    category: { type: String, required: true },
    author: { type: String, default: '' },
    date: { type: String, required: true }, // "YYYY-MM-DD"
    image: { type: String, default: '' },
    featured: { type: Boolean, default: false }, // shown large at the top of the Blog page (only one)
    draft: { type: Boolean, default: false }, // drafts are only visible to admins
    products: { type: [Number], default: [] }, // product ids for "Shop the Look"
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