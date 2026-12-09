/**
 * Newsletter sign-ups and email settings — handled by the server (routes in server/src/routes/index.js).
 * The emails themselves (order confirmations, password reset…) are sent by the server.
 */
import { api } from './api';

/* ------------------------------------------------------------- Newsletter */

/** source: 'home' · 'blog' · 'footer'. Server errors come back with `fields.email`. */
export async function subscribe(email, source) {
  await api.post('/newsletter', { email, source });
}

/** From the link in the emails. Returns the email that was unsubscribed. */
export async function unsubscribe(token) {
  const { email } = await api.post('/newsletter/unsubscribe', { token });
  return email;
}

/** Admin: everyone who signed up, newest first. */
export async function fetchSubscribers() {
  const { subscribers } = await api.get('/admin/subscribers');
  return subscribers;
}

export async function deleteSubscriber(id) {
  await api.delete(`/admin/subscribers/${id}`);
}

/* ---------------------------------------------------------------- Admin */

/** { enabled, from, host, notifyEmail } */
export const fetchEmailStatus = () => api.get('/admin/email');

/** Sends a test email to the signed-in admin. Returns { sent, to } (sent: false = emails aren't set up). */
export const sendTestEmail = () => api.post('/admin/email/test');