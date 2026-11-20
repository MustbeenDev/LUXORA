/**
 * Checkout settings: countries, provinces, delivery methods, payment methods, card brands.
 * ⚠️ Sample values — adjust to the places you deliver and the payment partners you use.
 */

export const COUNTRIES = [
  { value: 'PK', label: 'Pakistan' },
  { value: 'AE', label: 'United Arab Emirates' },
  { value: 'SA', label: 'Saudi Arabia' },
  { value: 'QA', label: 'Qatar' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
  { value: 'AU', label: 'Australia' },
];

export const DEFAULT_COUNTRY = 'PK';

/** Shown as a dropdown when the country is Pakistan; other countries get a text field. */
export const PK_PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

/**
 * Delivery methods. Standard uses the cart rule (free over the threshold, otherwise SHIPPING_RATE).
 * days: [min, max] business days used for the estimated delivery date.
 */
export const DELIVERY_METHODS = [
  { id: 'standard', label: 'Standard Delivery', days: [5, 9], price: null },
  { id: 'express', label: 'Express Delivery', days: [2, 4], price: 35 },
];

/**
 * Payment methods.
 * 👉 These are front-end only. Before going live, connect each one to your payment provider
 *    (card gateway, JazzCash / Easypaisa merchant APIs). Card details are never stored by this site.
 */
export const PAYMENT_METHODS = [
  {
    id: 'card',
    label: 'Debit / Credit Card',
    description: 'Visa, Mastercard, American Express, UnionPay, Discover & JCB',
  },
  {
    id: 'jazzcash',
    label: 'JazzCash',
    description: 'Pay from your JazzCash mobile account',
  },
  {
    id: 'easypaisa',
    label: 'Easypaisa',
    description: 'Pay from your Easypaisa mobile account',
  },
  {
    id: 'cod',
    label: 'Cash on Delivery',
    description: 'Pay in cash when your order arrives',
  },
];

export const DEFAULT_PAYMENT_METHOD = 'card';

/**
 * Card brands detected from the first digits of the number.
 * gaps: where spaces go when formatting (Amex is 4-6-5, the others 4-4-4-4…).
 */
export const CARD_BRANDS = [
  { id: 'amex', label: 'American Express', short: 'Amex', pattern: /^3[47]/, lengths: [15], cvc: 4, gaps: [4, 10] },
  { id: 'visa', label: 'Visa', short: 'Visa', pattern: /^4/, lengths: [13, 16, 19], cvc: 3, gaps: [4, 8, 12] },
  {
    id: 'mastercard',
    label: 'Mastercard',
    short: 'Mastercard',
    pattern: /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/,
    lengths: [16],
    cvc: 3,
    gaps: [4, 8, 12],
  },
  { id: 'unionpay', label: 'UnionPay', short: 'UnionPay', pattern: /^62/, lengths: [16, 17, 18, 19], cvc: 3, gaps: [4, 8, 12] },
  {
    id: 'discover',
    label: 'Discover',
    short: 'Discover',
    pattern: /^(6011|65|64[4-9])/,
    lengths: [16, 19],
    cvc: 3,
    gaps: [4, 8, 12],
  },
  { id: 'jcb', label: 'JCB', short: 'JCB', pattern: /^35(2[89]|[3-8]\d)/, lengths: [16, 17, 18, 19], cvc: 3, gaps: [4, 8, 12] },
];