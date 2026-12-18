import { api } from './api';

export async function fetchPosts() {
  const { posts } = await api.get('/posts');
  return posts;
}

export async function createPost(details) {
  const { post } = await api.post('/admin/posts', details);
  return post;
}

export async function updatePost(slug, changes) {
  const { post } = await api.patch(`/admin/posts/${encodeURIComponent(slug)}`, changes);
  return post;
}

export async function deletePost(slug) {
  await api.delete(`/admin/posts/${encodeURIComponent(slug)}`);
}

export async function sendMessage(form) {
  await api.post('/messages', form);
}

export async function fetchMessages() {
  const { messages } = await api.get('/admin/messages');
  return messages;
}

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

export async function fetchReviews(productId) {
  const { reviews } = await api.get(`/products/${productId}/reviews`);
  return reviews;
}

export async function addReview(productId, form) {
  const { review } = await api.post(`/products/${productId}/reviews`, form);
  return review;
}

export async function deleteReview(id) {
  await api.delete(`/admin/reviews/${id}`);
}