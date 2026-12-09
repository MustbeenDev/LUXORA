/**
 * The payment page (LUXORA Pay — the store's test gateway). Routes in server/src/routes/index.js.
 * Every call returns the page's latest state: { payment, order, returnUrl, serverTime }.
 * Failed payments (declined card, declined request) throw an error with status 402 and the reason.
 */
import { api } from './api';

const path = (paymentId, action = '') => `/payments/${encodeURIComponent(paymentId)}${action}`;

export const fetchPayment = (paymentId) => api.get(path(paymentId));

/** { number, name, expiry, cvc } — a working test card moves on to the bank's verification code. */
export const payWithCard = (paymentId, card) => api.post(path(paymentId, '/card'), card);

/** The 6-digit 3-D Secure code. */
export const verifyCardCode = (paymentId, code) => api.post(path(paymentId, '/verify'), { code });

/** { method: 'jazzcash' | 'easypaisa', number, cnic } — sends the payment request to the customer's app. */
export const requestWalletPayment = (paymentId, details) => api.post(path(paymentId, '/wallet'), details);

/** Test mode only: what the customer's app sends after they approve / decline. */
export const approveWalletPayment = (paymentId) => api.post(path(paymentId, '/wallet/approve'));
export const declineWalletPayment = (paymentId) => api.post(path(paymentId, '/wallet/decline'));

/** Back from the code / request step, to try again or use another method. */
export const restartPayment = (paymentId) => api.post(path(paymentId, '/restart'));

export const cancelPayment = (paymentId) => api.post(path(paymentId, '/cancel'));

/** Admin: every payment page opened for an order, newest first. */
export async function fetchOrderPayments(orderId) {
  const { payments } = await api.get(`/admin/orders/${encodeURIComponent(orderId)}/payments`);
  return payments;
}
/**
 * Stripe Checkout: redirects the customer to Stripe's hosted payment page.
 */
export const createStripeCheckout = (orderId, key) =>
  api.post(`/orders/${encodeURIComponent(orderId)}/stripe-checkout`, { key });

export const verifyStripeCheckout = (orderId, key, sessionId) =>
  api.post(`/orders/${encodeURIComponent(orderId)}/stripe-verify`, { key, sessionId });