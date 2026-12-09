/**
 * Cart limits and the Standard Delivery charge.
 *
 * Coupon codes are stored on the server — manage them in Admin → Coupons.
 * (The first time the server starts it adds three sample codes: WELCOME15, SAVE50 and FREESHIP.)
 *
 * type: 'percent'  → value = % off the subtotal
 *       'fixed'    → value = amount off the subtotal
 *       'shipping' → free delivery
 * minSubtotal: the cart subtotal needed before the code works
 * active:      false = switched off (customers can't use it)
 * expiresAt:   last day the code works, "YYYY-MM-DD" (null = no end date)
 * showInCart:  suggest this code under the coupon box in the cart
 */
import { STORE_SETTINGS } from './storeSettings';

/** Standard Delivery charge when the order is below the free-shipping amount (Admin → Settings). */
export const SHIPPING_RATE = STORE_SETTINGS.delivery.standardRate;

/** Highest quantity allowed per cart line (the server uses the same limit). */
export const MAX_QUANTITY_PER_ITEM = 10;