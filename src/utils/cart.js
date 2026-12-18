
import { SHIPPING_RATE } from '../data/coupons';
import { FREE_SHIPPING_THRESHOLD } from '../data/productDetails';
import { formatPrice } from './format';
import { getEffectivePrice, isOfferActive } from './offers';

const roundMoney = (value) => Math.round(Number(value) * 100) / 100;

const toValidPrice = (value) => {
  if (value === null || value === undefined || value === '') return null;

  const price = Number(value);

  return Number.isFinite(price) && price >= 0 ? price : null;
};

export const normalizeCode = (code = '') =>
  String(code).trim().toUpperCase();

export const todayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const isCouponExpired = (coupon, today = todayKey()) =>
  Boolean(coupon.expiresAt && coupon.expiresAt < today);

export const isCouponLive = (coupon, today = todayKey()) =>
  coupon.active !== false && !isCouponExpired(coupon);

export const findCoupon = (coupons, code) =>
  coupons.find((coupon) => coupon.code === normalizeCode(code)) ?? null;

export function getCouponProblem(coupon, subtotal) {
  if (coupon.active === false) {
    return `${coupon.code} is no longer available.`;
  }

  if (isCouponExpired(coupon)) {
    return `${coupon.code} has expired.`;
  }

  const minimum = Number(coupon.minSubtotal) || 0;

  if (subtotal < minimum) {
    return `Add ${formatPrice(minimum - subtotal)} more to use ${coupon.code}.`;
  }

  return null;
}

export function validateCoupon(code, subtotal, coupons) {
  const normalized = normalizeCode(code);

  if (!normalized) {
    return {
      ok: false,
      error: 'Please enter a coupon code.',
    };
  }

  const coupon = findCoupon(coupons, normalized);

  if (!coupon) {
    return {
      ok: false,
      error: `“${normalized}” is not a valid coupon code.`,
    };
  }

  const problem = getCouponProblem(coupon, subtotal);

  return problem
    ? { ok: false, error: problem }
    : { ok: true, coupon };
}

/**
 * Gets the effective unit price for a cart line.
 * Marketplace lines use their selected seller listing price and offer.
 */
function getCartItemPrice(item) {
  const savedUnitPrice = toValidPrice(item.unitPrice);

  if (savedUnitPrice !== null) {
    return savedUnitPrice;
  }

  if (item.listingId) {
    const listingPrice = toValidPrice(item.listingPrice);

    if (listingPrice !== null) {
      return getEffectivePrice({
        ...(item.product || {}),
        price: listingPrice,
        offer: item.listingOffer,
      });
    }
  }

  const productPrice = toValidPrice(item.product?.price);

  if (productPrice === null) return 0;

  return getEffectivePrice({
    ...item.product,
    price: productPrice,
  });
}

/**
 * Gets the original price before seller/product offer discounts.
 */
function getCartItemOriginalPrice(item) {
  if (item.listingId) {
    const listingPrice = toValidPrice(item.listingPrice);

    if (listingPrice !== null) return listingPrice;
  }

  const oldPrice = toValidPrice(item.product?.oldPrice);

  if (oldPrice !== null && oldPrice > 0) {
    return oldPrice;
  }

  return toValidPrice(item.product?.price) ?? 0;
}

/**
 * Calculates marketplace and legacy cart totals.
 * Shipping threshold is based on subtotal before coupon discounts.
 */
export function calculateTotals(
  cartItems = [],
  couponCode,
  coupons = [],
) {
  const validItems = cartItems.filter(
    (item) => item && Number(item.quantity) > 0,
  );

  const subtotal = roundMoney(
    validItems.reduce((sum, item) => {
      const price = getCartItemPrice(item);
      const quantity = Number(item.quantity);

      return sum + price * quantity;
    }, 0),
  );

  const itemCount = validItems.reduce(
    (sum, item) => sum + Number(item.quantity),
    0,
  );

  const savings = roundMoney(
    validItems.reduce((sum, item) => {
      const originalPrice = getCartItemOriginalPrice(item);
      const currentPrice = getCartItemPrice(item);
      const quantity = Number(item.quantity);

      return (
        sum +
        Math.max(0, originalPrice - currentPrice) * quantity
      );
    }, 0),
  );

  const coupon = couponCode
    ? findCoupon(coupons, couponCode)
    : null;

  const couponIssue = coupon
    ? getCouponProblem(coupon, subtotal)
    : null;

  let discount = 0;
  let couponFreeShipping = false;

  if (coupon && !couponIssue) {
    const couponValue = Math.max(0, Number(coupon.value) || 0);

    if (coupon.type === 'percent') {
      discount = Math.min(
        subtotal,
        roundMoney((subtotal * couponValue) / 100),
      );
    } else if (coupon.type === 'fixed') {
      discount = Math.min(couponValue, subtotal);
    } else if (coupon.type === 'shipping') {
      couponFreeShipping = true;
    }
  }

  const freeShipping =
    subtotal >= FREE_SHIPPING_THRESHOLD || couponFreeShipping;

  const shipping =
    itemCount === 0 || freeShipping
      ? 0
      : SHIPPING_RATE;

  const total = roundMoney(
    Math.max(0, subtotal - discount) + shipping,
  );

  return {
    subtotal,
    itemCount,
    savings,
    coupon,
    couponActive: Boolean(coupon) && !couponIssue,
    couponIssue,
    discount: roundMoney(discount),
    shipping,
    freeShipping,
    amountToFreeShipping: roundMoney(
      Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal),
    ),
    total,
  };
}
