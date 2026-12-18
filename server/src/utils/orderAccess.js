import { timingSafeEqual } from 'node:crypto';
import { getSessionUser } from '../middleware/auth.js';

const sameKey = (given, stored) => {
  if (typeof given !== 'string' || !stored || given.length !== stored.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(stored));
};

export async function canOpenOrder(req, order, key) {
  if (!order) return false;
  if (sameKey(key, order.accessKey)) return true;
  const user = await getSessionUser(req);
  return user?.role === 'admin' || Boolean(user && order.userId?.equals(user._id));
}

export const normalizeOrderNumber = (value) =>
  String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/^#/, '')
    .replace(/\s+/g, '')
    .replace(/^LX-?/, 'LX-');