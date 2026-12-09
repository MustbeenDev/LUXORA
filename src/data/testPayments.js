/**
 * LUXORA Pay — the store's built-in TEST payment gateway (shown on the payment page).
 * No real money moves: only these test details work, real cards are refused.
 * 👉 Keep in step with server/src/data/testPayments.js (the server decides what happens).
 */

export const GATEWAY_NAME = 'LUXORA Pay';

/** Any future expiry date, any CVC and any name work with these cards. */
export const TEST_CARDS = [
  { number: '4242 4242 4242 4242', brand: 'Visa', result: 'Payment succeeds' },
  { number: '5555 5555 5555 4444', brand: 'Mastercard', result: 'Payment succeeds' },
  { number: '4000 0000 0000 0002', brand: 'Visa', result: 'Declined by the bank' },
  { number: '4000 0000 0000 9995', brand: 'Visa', result: 'Not enough funds' },
];

/** The 3-D Secure code "sent by the bank". */
export const TEST_OTP = '123456';

/** Methods paid on the payment page (Cash on Delivery isn't). */
export const ONLINE_METHODS = ['card', 'jazzcash', 'easypaisa'];
export const WALLET_METHODS = ['jazzcash', 'easypaisa'];