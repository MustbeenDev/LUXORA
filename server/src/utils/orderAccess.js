import { timingSafeEqual } from 'node:crypto';
import { getSessionUser } from '../middleware/auth.js';

/** Compares the order key from the link without leaking timing information. */
const sameKey = (given, stored) => {
  if (typeof given !== 'string' || !stored || given.length !== stored.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(stored));
};

/**
 * Who may open an order (its page, or pay for it): the browser that placed it or the link in the
 * order emails (its key), the signed-in customer who placed it, and admins.
 * The order must be loaded with .select('+accessKey').
 */
export async function canOpenOrder(req, order, key) {
  if (!order) return false;
  if (sameKey(key, order.accessKey)) return true;
  const user = await getSessionUser(req);
  return user?.role === 'admin' || Boolean(user && order.userId?.equals(user._id));
}

/** "#lx 1234567" → "LX-1234567" */
export const normalizeOrderNumber = (value) =>
  String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/^#/, '')
    .replace(/\s+/g, '')
    .replace(/^LX-?/, 'LX-');