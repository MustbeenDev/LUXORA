export const BRAND_NAME = 'LUXORA';

export const DELIVERY_METHODS = [
  { id: 'standard', label: 'Standard Delivery', days: [5, 9] },
  { id: 'express', label: 'Express Delivery', days: [2, 4] },
];

export const PAYMENT_METHODS = [
  { id: 'card', label: 'Debit / Credit Card' },
  { id: 'jazzcash', label: 'JazzCash' },
  { id: 'easypaisa', label: 'Easypaisa' },
  { id: 'cod', label: 'Cash on Delivery' },
];

export const WALLET_METHODS = ['jazzcash', 'easypaisa'];

export const COUNTRIES = {
  PK: 'Pakistan',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  QA: 'Qatar',
  GB: 'United Kingdom',
  US: 'United States',
  CA: 'Canada',
  AU: 'Australia',
};

export const DEFAULT_DELIVERY = { freeOver: 100, standardRate: 15, expressRate: 35 };
export const DEFAULT_RETURN_DAYS = 30;
export const DEFAULT_CONTACT = {
  phone: '+92 300 1234567',
  email: 'support@luxora.com',
  address: ['24-B Main Boulevard, Gulberg III', 'Lahore 54000, Pakistan'],
};

export const MAX_QUANTITY_PER_ITEM = 10;
export const MAX_CART_LINES = 50;

export const ORDER_STATUSES = ['pending_payment', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
export const PAYMENT_STATUSES = ['paid', 'unpaid', 'refunded'];

export const CONTACT_TOPICS = [
  { value: 'order', label: 'An existing order', needsOrder: true },
  { value: 'product', label: 'A product question' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'returns', label: 'Returns & refunds', needsOrder: true },
  { value: 'trade', label: 'Trade & bulk orders' },
  { value: 'other', label: 'Something else' },
];

export const BLOG_CATEGORIES = ['buying-guides', 'styling', 'inspiration', 'care', 'behind-the-scenes'];

export const MAX_LOOK_PRODUCTS = 8;

export const NEWSLETTER_COUPON = 'WELCOME15';