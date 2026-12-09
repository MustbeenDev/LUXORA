/**
 * Orders — stored on the server (routes in server/src/routes/index.js).
 * The server prices every order itself; the website's totals are only for showing.
 */
import { api } from './api';

// Each order placed in this browser gets a private key, so its page can be opened again later
// (also by guests). Kept here: { 'LX-1234567': 'key…' }.
const KEYS_STORAGE = 'luxora:order-keys';
const MAX_KEYS = 50;

function readKeys() {
  try {
    return JSON.parse(window.localStorage.getItem(KEYS_STORAGE)) ?? {};
  } catch {
    return {};
  }
}

function rememberKey(orderId, key) {
  try {
    const keys = Object.entries({ ...readKeys(), [orderId]: key }).slice(-MAX_KEYS);
    window.localStorage.setItem(KEYS_STORAGE, JSON.stringify(Object.fromEntries(keys)));
  } catch {
    // Storage blocked: the order page can still be opened from the account or Track Order.
  }
}
export function getOrderAccessKey(orderId) {
  return readKeys()[orderId] ?? null;
}

/* ------------------------------------------------------------------ Shop */

/**
 * Places the order. Returns { order, payment }: `payment` ({ id }) is set for card, JazzCash and Easypaisa
 * orders — the customer pays on /pay/:id next. Errors: 400 (form `fields`) or 409 (cart, coupon or total changed).
 */
export async function placeOrder(request) {
  const { order, accessKey, payment } = await api.post('/orders', request);
  rememberKey(order.id, accessKey);
  return { order, payment: payment ?? null };
}

/** "Complete payment" on the order page: opens a new payment page. Returns { id }. */
export async function startPayment(orderId) {
  const { payment } = await api.post(`/orders/${encodeURIComponent(orderId)}/pay`, { key: readKeys()[orderId] });
  return payment;
}

/**
 * One order for its confirmation page (placed in this browser, by this account, or any order for admins).
 * `linkKey` comes from the link in the order emails (/order/LX-…?key=…), so the page opens in any browser;
 * it's remembered here for next time.
 */
export async function fetchOrder(orderId, linkKey = null) {
  const key = (linkKey && /^[a-f0-9]{48}$/.test(linkKey) ? linkKey : null) ?? readKeys()[orderId];
  const { order } = await api.get(`/orders/${encodeURIComponent(orderId)}${key ? `?key=${key}` : ''}`);
  if (key && key !== readKeys()[orderId]) rememberKey(order.id, key);
  return order;
}

/** Track Order: the order number + the email or phone used at checkout. Throws a 404 error when nothing matches. */
export async function trackOrder(orderNumber, contact) {
  const { order } = await api.post('/orders/track', { orderNumber, contact });
  return order;
}

/** Orders placed while signed in to this account, newest first. */
export async function fetchMyOrders() {
  const { orders } = await api.get('/account/orders');
  return orders;
}

/* ----------------------------------------------------------------- Admin */

export async function fetchAllOrders() {
  const { orders } = await api.get('/admin/orders');
  return orders;
}

/**
 * changes: { status, note, notify } · { paymentStatus: 'paid' } · { paymentStatus: 'refunded' }
 * (notify: false = don't email the customer). Returns { order, email: 'sent' | 'not-set-up' | null }.
 */
export async function updateOrder(orderId, changes) {
  const { order, email } = await api.patch(`/admin/orders/${encodeURIComponent(orderId)}`, changes);
  return { order, email: email ?? null };
}

/** Adds the sample orders and returns them. */
export async function addSampleOrders() {
  const { orders } = await api.post('/admin/orders/samples');
  return orders;
}

export async function removeSampleOrders() {
  await api.delete('/admin/orders/samples');
}