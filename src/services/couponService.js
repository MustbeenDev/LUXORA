import { api } from './api';

export async function fetchCartCoupons(savedCode) {
  const { coupons } = await api.get(`/coupons${savedCode ? `?code=${encodeURIComponent(savedCode)}` : ''}`);
  return coupons;
}

export async function fetchCoupon(code) {
  try {
    const { coupon } = await api.get(`/coupons/${encodeURIComponent(code)}`);
    return coupon;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export async function fetchAllCoupons() {
  const { coupons } = await api.get('/admin/coupons');
  return coupons;
}

export async function createCoupon(details) {
  const { coupon } = await api.post('/admin/coupons', details);
  return coupon;
}

export async function updateCoupon(code, changes) {
  const { coupon } = await api.patch(`/admin/coupons/${encodeURIComponent(code)}`, changes);
  return coupon;
}

export async function deleteCoupon(code) {
  await api.delete(`/admin/coupons/${encodeURIComponent(code)}`);
}