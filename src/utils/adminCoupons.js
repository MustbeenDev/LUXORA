/** Helpers for Admin → Coupons. */
import { countsTowardsSales } from './adminStats';
import { isCouponExpired, normalizeCode, todayKey } from './cart';
import { formatPrice, formatWholePrice } from './format';

export const COUPON_TYPES = [
  { value: 'percent', label: 'Percentage off', hint: 'e.g. 15% off the subtotal' },
  { value: 'fixed', label: 'Fixed amount off', hint: 'e.g. $50 off the subtotal' },
  { value: 'shipping', label: 'Free delivery', hint: 'Standard Delivery becomes free' },
];

/** "15% off" · "$50 off" · "Free delivery" */
export function formatDiscount(coupon) {
  if (coupon.type === 'percent') return `${coupon.value}% off`;
  if (coupon.type === 'fixed') return `${formatPrice(coupon.value)} off`;
  return 'Free delivery';
}

/** Description used when the admin leaves it empty, e.g. "$50 off orders over $500". */
export function describeCoupon({ type, value, minSubtotal }) {
  const over = minSubtotal > 0 ? `orders over ${formatWholePrice(minSubtotal)}` : '';
  if (type === 'shipping') return over ? `Free delivery on ${over}` : 'Free delivery on any order';
  const amount = type === 'percent' ? `${value}%` : formatWholePrice(value);
  return `${amount} off ${over || 'your order'}`;
}

/** 'active' | 'expired' | 'off' */
export function getCouponStatus(coupon) {
  if (coupon.active === false) return 'off';
  return isCouponExpired(coupon) ? 'expired' : 'active';
}

export const COUPON_STATUS = {
  active: { label: 'Active', className: 'bg-olive/10 text-olive' },
  expired: { label: 'Expired', className: 'bg-gold/15 text-ink' },
  off: { label: 'Off', className: 'bg-line text-muted' },
};

const endDateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** "2026-12-31" → "Dec 31, 2026" (read at local noon so time zones never shift the day). */
export const formatEndDate = (date) => endDateFormat.format(new Date(`${date}T12:00:00`));

/** { CODE: { orders, discount, sales } } from orders that weren't cancelled. */
export function getCouponUsage(orders) {
  const usage = {};
  orders.filter(countsTowardsSales).forEach((order) => {
    const code = order.totals.couponCode;
    if (!code) return;
    usage[code] ??= { orders: 0, discount: 0, sales: 0 };
    usage[code].orders += 1;
    usage[code].discount += order.totals.discount;
    usage[code].sales += order.totals.total;
  });
  return usage;
}

/* ---------------------------------- Form ---------------------------------- */

const toText = (value) => (value === null || value === undefined || value === 0 ? '' : String(value));

export function couponToForm(coupon) {
  if (!coupon) {
    return {
      code: '',
      type: 'percent',
      value: '',
      minSubtotal: '',
      description: '',
      expiresAt: '',
      active: true,
      showInCart: false,
    };
  }
  return {
    code: coupon.code,
    type: coupon.type,
    value: coupon.type === 'shipping' ? '' : String(coupon.value),
    minSubtotal: toText(coupon.minSubtotal),
    description: coupon.description ?? '',
    expiresAt: coupon.expiresAt ?? '',
    active: coupon.active !== false,
    showInCart: Boolean(coupon.showInCart),
  };
}

/** Random 8-character code without look-alike letters (no O/0, I/1). */
export function generateCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}

const isNumber = (value) => value !== '' && Number.isFinite(Number(value));

/** Returns { field: message } for every problem. `initial` = the values the form started with. */
export function validateCouponForm(form, coupons, initial, isNew) {
  const errors = {};
  const code = normalizeCode(form.code);

  if (isNew) {
    if (!code) errors.code = 'Please enter a code.';
    else if (!/^[A-Z0-9_-]{3,20}$/.test(code)) errors.code = 'Use 3–20 letters, numbers, dashes or underscores (no spaces).';
    else if (coupons.some((coupon) => coupon.code === code)) errors.code = 'A coupon with this code already exists.';
  }

  if (form.type === 'percent') {
    if (!isNumber(form.value) || !Number.isInteger(Number(form.value)) || Number(form.value) < 1 || Number(form.value) > 100) {
      errors.value = 'Enter a whole number from 1 to 100.';
    }
  } else if (form.type === 'fixed') {
    if (!isNumber(form.value) || Number(form.value) <= 0) errors.value = 'Enter an amount greater than 0.';
    else if (Number(form.value) > 10000) errors.value = 'That amount looks too high.';
  }

  if (form.minSubtotal !== '' && (!isNumber(form.minSubtotal) || Number(form.minSubtotal) < 0)) {
    errors.minSubtotal = 'Enter 0 or more, or leave it empty.';
  }
  if (form.description.trim().length > 80) errors.description = 'Keep the description under 80 characters.';

  if (form.expiresAt && form.expiresAt !== initial.expiresAt) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.expiresAt)) errors.expiresAt = 'Choose a valid date.';
    else if (form.expiresAt < todayKey()) errors.expiresAt = 'Choose today or a later date.';
  }
  return errors;
}

/** Turns form values into the saved coupon. */
export function formToCoupon(form) {
  const coupon = {
    code: normalizeCode(form.code),
    type: form.type,
    value: form.type === 'shipping' ? 0 : Math.round(Number(form.value) * 100) / 100,
    minSubtotal: form.minSubtotal === '' ? 0 : Math.round(Number(form.minSubtotal) * 100) / 100,
    active: form.active,
    expiresAt: form.expiresAt || null,
    showInCart: form.showInCart,
  };
  coupon.description = form.description.trim().replace(/\.+$/, '') || describeCoupon(coupon);
  return coupon;
}