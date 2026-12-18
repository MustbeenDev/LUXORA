export const GATEWAY_NAME = 'LUXORA Pay (test mode)';

export const PAYMENT_SESSION_MINUTES = 30;

export const WALLET_REQUEST_SECONDS = 120;

export const MAX_FAILED_ATTEMPTS = 5;

export const TEST_OTP = '123456';
export const MAX_OTP_TRIES = 3;

export const TEST_CARDS = {
  '4242424242424242': { result: 'success' },
  '5555555555554444': { result: 'success' },
  '4000000000000002': { result: 'declined', message: 'Your card was declined by the bank. Try another card.' },
  '4000000000009995': { result: 'declined', message: 'This card doesn’t have enough funds. Try another card.' },
};

export const ONLINE_METHODS = ['card', 'jazzcash', 'easypaisa'];