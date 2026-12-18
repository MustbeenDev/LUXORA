export const GATEWAY_NAME = 'LUXORA Pay';

export const TEST_CARDS = [
  { number: '4242 4242 4242 4242', brand: 'Visa', result: 'Payment succeeds' },
  { number: '5555 5555 5555 4444', brand: 'Mastercard', result: 'Payment succeeds' },
  { number: '4000 0000 0000 0002', brand: 'Visa', result: 'Declined by the bank' },
  { number: '4000 0000 0000 9995', brand: 'Visa', result: 'Not enough funds' },
];

export const TEST_OTP = '123456';

export const ONLINE_METHODS = ['card', 'jazzcash', 'easypaisa'];
export const WALLET_METHODS = ['jazzcash', 'easypaisa'];