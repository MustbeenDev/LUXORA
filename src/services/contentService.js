/**
 * Blog articles, Contact messages and product reviews — stored on the server
 * (routes in server/src/routes/index.js).
 */
import { api } from './api';

/* ----------------------------------------------------------------- Blog */

/** Published articles (admins also get their drafts). */
export async function fetchPosts() {
  const { posts } = await api.get('/posts');
  return posts;
}

/** Admin. Returns the saved article. Server errors come back with `fields` for the article form. */
export async function createPost(details) {
  const { post } = await api.post('/admin/posts', details);
  return post;
}

/** Admin. Send only what changes; `changes` may include a new slug. Returns the saved article. */
export async function updatePost(slug, changes) {
  const { post } = await api.patch(`/admin/posts/${encodeURIComponent(slug)}`, changes);
  return post;
}

export async function deletePost(slug) {
  await api.delete(`/admin/posts/${encodeURIComponent(slug)}`);
}

/* ------------------------------------------------------------- Messages */

/** The Contact form. Server errors come back with `fields` for the form. */
export async function sendMessage(form) {
  await api.post('/messages', form);
}

/** Admin: every message, newest first. */
export async function fetchMessages() {
  const { messages } = await api.get('/admin/messages');
  return messages;
}

/** Admin. changes: { read } · { archived } · { replied } (all true/false). Returns the saved message. */
export async function updateMessage(id, changes) {
  const { message } = await api.patch(`/admin/messages/${id}`, changes);
  return message;
}

export async function markMessagesRead(ids) {
  await api.post('/admin/messages/mark-read', { ids });
}

export async function deleteMessage(id) {
  await api.delete(`/admin/messages/${id}`);
}

/* -------------------------------------------------------------- Reviews */

/** Reviews of one product, newest first. */
export async function fetchReviews(productId) {
  const { reviews } = await api.get(`/products/${productId}/reviews`);
  return reviews;
}

/** Returns the saved review. Server errors come back with `fields` for the review form. */
export async function addReview(productId, form) {
  const { review } = await api.post(`/products/${productId}/reviews`, form);
  return review;
}

/** Admin: removes a review from the product page. */
export async function deleteReview(id) {
  await api.delete(`/admin/reviews/${id}`);
}