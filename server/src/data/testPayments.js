/**
 * LUXORA Pay — the store's built-in TEST payment gateway.
 *
 * It works like a real card / JazzCash / Easypaisa gateway (payment page, 3-D Secure code,
 * mobile-account approval, declines, time limits), but no real money ever moves and only
 * the test details below are accepted. Real card numbers are refused.
 * 👉 Keep this list in step with TEST_CARDS in src/data/testPayments.js (shown on the payment page).
 */

export const GATEWAY_NAME = 'LUXORA Pay (test mode)';

/** How long a payment page stays open. */
export const PAYMENT_SESSION_MINUTES = 30;

/** How long the customer has to approve a JazzCash / Easypaisa request. */
export const WALLET_REQUEST_SECONDS = 120;

/** Failed tries (declined cards, wrong codes, declined requests) before the payment page closes. */
export const MAX_FAILED_ATTEMPTS = 5;

/** The 3-D Secure code "sent by the bank". */
export const TEST_OTP = '123456';
export const MAX_OTP_TRIES = 3;

/** Card number → what happens. Any future expiry date, any CVC and any name work. */
export const TEST_CARDS = {
  '4242424242424242': { result: 'success' },
  '5555555555554444': { result: 'success' },
  '4000000000000002': { result: 'declined', message: 'Your card was declined by the bank. Try another card.' },
  '4000000000009995': { result: 'declined', message: 'This card doesn’t have enough funds. Try another card.' },
};

/** Methods that are paid on the payment page (Cash on Delivery isn't). */
export const ONLINE_METHODS = ['card', 'jazzcash', 'easypaisa'];