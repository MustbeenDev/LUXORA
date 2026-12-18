import { api } from './api';

const path = (paymentId, action = '') => `/payments/${encodeURIComponent(paymentId)}${action}`;

export const fetchPayment = (paymentId) => api.get(path(paymentId));

export const payWithCard = (paymentId, card) => api.post(path(paymentId, '/card'), card);

export const verifyCardCode = (paymentId, code) => api.post(path(paymentId, '/verify'), { code });

export const requestWalletPayment = (paymentId, details) => api.post(path(paymentId, '/wallet'), details);

export const approveWalletPayment = (paymentId) => api.post(path(paymentId, '/wallet/approve'));
export const declineWalletPayment = (paymentId) => api.post(path(paymentId, '/wallet/decline'));

export const restartPayment = (paymentId) => api.post(path(paymentId, '/restart'));

export const cancelPayment = (paymentId) => api.post(path(paymentId, '/cancel'));

export async function fetchOrderPayments(orderId) {
  const { payments } = await api.get(`/admin/orders/${encodeURIComponent(orderId)}/payments`);
  return payments;
}
export const createStripeCheckout = (orderId, key) =>
  api.post(`/orders/${encodeURIComponent(orderId)}/stripe-checkout`, { key });

export const verifyStripeCheckout = (orderId, key, sessionId) =>
  api.post(`/orders/${encodeURIComponent(orderId)}/stripe-verify`, { key, sessionId });