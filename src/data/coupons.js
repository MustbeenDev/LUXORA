/**
 * Coupon codes and shipping settings used by the cart (and later the checkout).
 * ⚠️ Example offers — replace with your real promotions.
 *
 * type: 'percent'  → value = % off the subtotal
 *       'fixed'    → value = amount off the subtotal
 *       'shipping' → free delivery
 * minSubtotal: the cart subtotal needed before the code works
 */
export const COUPONS = [
  {
    code: 'WELCOME15',
    type: 'percent',
    value: 15,
    minSubtotal: 0,
    description: '15% off your first order',
  },
  {
    code: 'SAVE50',
    type: 'fixed',
    value: 50,
    minSubtotal: 500,
    description: '$50 off orders over $500',
  },
  {
    code: 'FREESHIP',
    type: 'shipping',
    value: 0,
    minSubtotal: 0,
    description: 'Free delivery on any order',
  },
];

/** Flat delivery charge when the order is below the free-shipping threshold. */
export const SHIPPING_RATE = 15;

/** Highest quantity allowed per cart line. */
export const MAX_QUANTITY_PER_ITEM = 10;