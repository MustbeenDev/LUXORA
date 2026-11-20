import { COUPONS, SHIPPING_RATE } from '../data/coupons';
import { FREE_SHIPPING_THRESHOLD } from '../data/productDetails';
import { formatPrice } from './format';

const roundMoney = (value) => Math.round(value * 100) / 100;

export const normalizeCode = (code = '') => code.trim().toUpperCase();

export const findCoupon = (code) => COUPONS.find((coupon) => coupon.code === normalizeCode(code)) ?? null;

/** Checks a code before applying it. Returns { ok, coupon } or { ok: false, error }. */
export function validateCoupon(code, subtotal) {
  const normalized = normalizeCode(code);
  if (!normalized) return { ok: false, error: 'Please enter a coupon code.' };

  const coupon = findCoupon(normalized);
  if (!coupon) return { ok: false, error: `“${normalized}” is not a valid coupon code.` };

  if (subtotal < coupon.minSubtotal) {
    return {
      ok: false,
      error: `Add ${formatPrice(coupon.minSubtotal - subtotal)} more to use ${coupon.code}.`,
    };
  }
  return { ok: true, coupon };
}

/**
 * Cart totals. Free delivery is based on the subtotal before discounts.
 * If the cart drops below a coupon's minimum, the coupon stays saved but is paused (couponIssue).
 */
export function calculateTotals(cartItems, couponCode) {
  const subtotal = roundMoney(cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0));
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const savings = roundMoney(
    cartItems.reduce(
      (sum, item) =>
        item.product.oldPrice ? sum + (item.product.oldPrice - item.product.price) * item.quantity : sum,
      0,
    ),
  );

  const coupon = couponCode ? findCoupon(couponCode) : null;
  let discount = 0;
  let couponIssue = null;
  let couponFreeShipping = false;

  if (coupon) {
    if (subtotal < coupon.minSubtotal) {
      couponIssue = `Add ${formatPrice(coupon.minSubtotal - subtotal)} more to use ${coupon.code}.`;
    } else if (coupon.type === 'percent') {
      discount = roundMoney((subtotal * coupon.value) / 100);
    } else if (coupon.type === 'fixed') {
      discount = Math.min(coupon.value, subtotal);
    } else if (coupon.type === 'shipping') {
      couponFreeShipping = true;
    }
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