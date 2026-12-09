import mongoose from 'mongoose';

/** A product review written on a product page. */
const reviewSchema = new mongoose.Schema(
  {
    productId: { type: Number, required: true, index: true }, // the product's shop id
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true },
    comment: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // when written while signed in
  },
  { timestamps: true, versionKey: false },
);

reviewSchema.set('toJSON', {
  transform(_doc, ret) {
    return {
      id: ret._id.toString(),
      productId: ret.productId,
      name: ret.name,
      rating: ret.rating,
      title: ret.title,
      comment: ret.comment,
      date: ret.createdAt,
    };
  },
});

export default mongoose.model('Review', reviewSchema);