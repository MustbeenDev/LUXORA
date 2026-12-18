import { api } from './api';

export async function subscribe(email, source) {
  await api.post('/newsletter', { email, source });
}

export async function unsubscribe(token) {
  const { email } = await api.post('/newsletter/unsubscribe', { token });
  return email;
}

export async function fetchSubscribers() {
  const { subscribers } = await api.get('/admin/subscribers');
  return subscribers;
}

export async function deleteSubscriber(id) {
  await api.delete(`/admin/subscribers/${id}`);
}

export const fetchEmailStatus = () => api.get('/admin/email');

export const sendTestEmail = () => api.post('/admin/email/test');