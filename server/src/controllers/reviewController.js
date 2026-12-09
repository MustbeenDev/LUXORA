import mongoose from 'mongoose';
import { getSessionUser } from '../middleware/auth.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { assertValid, text } from '../utils/validate.js';

/** The product id from the address, e.g. /api/products/7/reviews → 7. */
function productIdFrom(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new ApiError(404, 'Product not found.');
  return id;
}

/** Checks the review form (same rules as the website). Field names match the form. */
function checkReview(body) {
  const review = {
    name: text(body.name),
    rating: Number(body.rating),
    title: text(body.title),
    comment: text(body.comment),
  };
  const errors = {};
  if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) errors.rating = 'Please choose a rating.';
  if (!review.name) errors.name = 'Please enter your name.';
  else if (review.name.length > 60) errors.name = 'Please use 60 characters or fewer.';
  if (!review.title) errors.title = 'Please add a short title.';
  else if (review.title.length > 120) errors.title = 'Keep the title under 120 characters.';
  if (review.comment.length < 10) errors.comment = 'Your review should be at least 10 characters.';
  else if (review.comment.length > 2000) errors.comment = 'Keep your review under 2,000 characters.';
  assertValid(errors);
  return review;
}

/** GET /api/products/:id/reviews — newest first. */
export async function listReviews(req, res) {
  const reviews = await Review.find({ productId: productIdFrom(req) }).sort({ createdAt: -1 });
  res.json({ reviews });
}

/** POST /api/products/:id/reviews — shown on the product page straight away. */
export async function addReview(req, res) {
  const productId = productIdFrom(req);
  if (!(await Product.exists({ id: productId }))) throw new ApiError(404, 'Product not found.');
  const fields = checkReview(req.body);
  const user = await getSessionUser(req);
  const review = await Review.create({ ...fields, productId, userId: user?._id ?? null });
  res.status(201).json({ review });
}

/** DELETE /api/admin/reviews/:id — admins can remove a review from the product page. */
export async function deleteReview(req, res) {
  const review = mongoose.isValidObjectId(req.params.id) ? await Review.findById(req.params.id) : null;
  if (!review) throw new ApiError(404, 'Review not found.');
  await review.deleteOne();
  res.status(204).end();
}