/**
 * Coupons — stored on the server (manage them in Admin → Coupons).
 * The shop only ever sees the codes suggested in the cart and codes the customer types.
 */
import { api } from './api';

/** Codes suggested in the cart, plus `savedCode` (the code in this browser's cart) so it can be checked again. */
export async function fetchCartCoupons(savedCode) {
  const { coupons } = await api.get(`/coupons${savedCode ? `?code=${encodeURIComponent(savedCode)}` : ''}`);
  return coupons;
}

/** One code typed in the cart. Returns null when the code doesn't exist. */
export async function fetchCoupon(code) {
  try {
    const { coupon } = await api.get(`/coupons/${encodeURIComponent(code)}`);
    return coupon;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

/* ----------------------------------------------------------------- Admin */

export async function fetchAllCoupons() {
  const { coupons } = await api.get('/admin/coupons');
  return coupons;
}

/** Returns the saved coupon. Server errors come back with `fields` for the coupon form. */
export async function createCoupon(details) {
  const { coupon } = await api.post('/admin/coupons', details);
  return coupon;
}

/** Send only what changes, e.g. updateCoupon('SAVE50', { active: false }). */
export async function updateCoupon(code, changes) {
  const { coupon } = await api.patch(`/admin/coupons/${encodeURIComponent(code)}`, changes);
  return coupon;
}

export async function deleteCoupon(code) {
  await api.delete(`/admin/coupons/${encodeURIComponent(code)}`);
}