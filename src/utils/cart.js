import { SHIPPING_RATE } from '../data/coupons';
import { FREE_SHIPPING_THRESHOLD } from '../data/productDetails';
import { formatPrice } from './format';
import { getEffectivePrice, isOfferActive } from './offers';

const roundMoney = (value) => Math.round(value * 100) / 100;

export const normalizeCode = (code = '') => code.trim().toUpperCase();

/** Today as "YYYY-MM-DD" in the shopper's own time zone (coupon end dates are compared with it). */
export const todayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const isCouponExpired = (coupon, today = todayKey()) => Boolean(coupon.expiresAt && coupon.expiresAt < today);

/** Switched on and not past its end date. */
export const isCouponLive = (coupon, today = todayKey()) => coupon.active !== false && !isCouponExpired(coupon, today);

export const findCoupon = (coupons, code) => coupons.find((coupon) => coupon.code === normalizeCode(code)) ?? null;

/** Why a coupon can't be used on this cart right now — or null when it can. */
export function getCouponProblem(coupon, subtotal) {
  if (coupon.active === false) return `${coupon.code} is no longer available.`;
  if (isCouponExpired(coupon)) return `${coupon.code} has expired.`;
  if (subtotal < coupon.minSubtotal) return `Add ${formatPrice(coupon.minSubtotal - subtotal)} more to use ${coupon.code}.`;
  return null;
}

/** Checks a code before applying it. Returns { ok, coupon } or { ok: false, error }. */
export function validateCoupon(code, subtotal, coupons) {
  const normalized = normalizeCode(code);
  if (!normalized) return { ok: false, error: 'Please enter a coupon code.' };

  const coupon = findCoupon(coupons, normalized);
  if (!coupon) return { ok: false, error: `“${normalized}” is not a valid coupon code.` };

  const problem = getCouponProblem(coupon, subtotal);
  return problem ? { ok: false, error: problem } : { ok: true, coupon };
}

/**
 * Cart totals. Free delivery is based on the subtotal before discounts.
 * If a saved coupon can't be used any more (cart below its minimum, switched off or expired),
 * it stays saved but is paused and `couponIssue` says why.
 */
export function calculateTotals(cartItems, couponCode, coupons) {
  const subtotal = roundMoney(
    cartItems.reduce((sum, item) => sum + getEffectivePrice(item.product) * item.quantity, 0),
  );
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const savings = roundMoney(
    cartItems.reduce(
      (sum, item) => {
        if (isOfferActive(item.product)) return sum + (item.product.price - getEffectivePrice(item.product)) * item.quantity;
        return item.product.oldPrice ? sum + (item.product.oldPrice - item.product.price) * item.quantity : sum;
      },
      0,
    ),
  );

  const coupon = couponCode ? findCoupon(coupons, couponCode) : null;
  const couponIssue = coupon ? getCouponProblem(coupon, subtotal) : null;
  let discount = 0;
  let couponFreeShipping = false;

  if (coupon && !couponIssue) {
    if (coupon.type === 'percent') discount = roundMoney((subtotal * coupon.value) / 100);
    else if (coupon.type === 'fixed') discount = Math.min(coupon.value, subtotal);
    else if (coupon.type === 'shipping') couponFreeShipping = true;
  }

  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD || couponFreeShipping;
  const shipping = itemCount === 0 || freeShipping ? 0 : SHIPPING_RATE;

  return {
    subtotal,
    itemCount,
    savings,
    coupon,
    couponActive: Boolean(coupon) && !couponIssue,
    couponIssue,
    discount,
    shipping,
    freeShipping,
    amountToFreeShipping: roundMoney(Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)),
    total: roundMoney(Math.max(0, subtotal - discount) + shipping),
  };
}