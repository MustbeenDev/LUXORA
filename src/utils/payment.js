/**
 * Card and mobile-account helpers for the payment page (LUXORA Pay).
 * The server checks everything again (server/src/utils/cards.js).
 */
import { CARD_BRANDS } from '../data/checkoutOptions';

export const digitsOnly = (value = '') => String(value).replace(/\D/g, '');

/* ---------------------------------- Cards --------------------------------- */

export const detectCardBrand = (number) => {
  const digits = digitsOnly(number);
  return digits ? (CARD_BRANDS.find((brand) => brand.pattern.test(digits)) ?? null) : null;
};

/** "4242424242424242" → "4242 4242 4242 4242" (Amex: "3782 822463 10005"). */
export const formatCardNumber = (value) => {
  const brand = detectCardBrand(value);
  const maxLength = brand ? Math.max(...brand.lengths) : 19;
  const digits = digitsOnly(value).slice(0, maxLength);
  const gaps = brand?.gaps ?? [4, 8, 12, 16];
  return digits.split('').reduce((out, digit, index) => (gaps.includes(index) ? `${out} ${digit}` : out + digit), '');
};

/** Standard checksum used by all major card networks. */
export const passesLuhn = (number) => {
  const digits = digitsOnly(number);
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return digits.length > 0 && sum % 10 === 0;
};

/** "0428" → "04/28" */
export const formatExpiry = (value) => {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

const expiryError = (value, now = new Date()) => {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return 'Enter the expiry date as MM/YY.';
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return 'Enter a valid month (01–12).';
  if (new Date(year, month, 0, 23, 59, 59) < now) return 'This card has expired.';
  return null;
};

/** { cardNumber, cardName, cardExpiry, cardCvc } → { field: message } ({} = fine). */
export function validateCardForm(form) {
  const errors = {};
  const brand = detectCardBrand(form.cardNumber);
  const length = digitsOnly(form.cardNumber).length;
  if (!length) errors.cardNumber = 'Please enter your card number.';
  else if (!brand) errors.cardNumber = 'This card type is not supported.';
  else if (!brand.lengths.includes(length) || !passesLuhn(form.cardNumber)) errors.cardNumber = 'Please check your card number.';
  if (!form.cardName.trim()) errors.cardName = 'Please enter the name on the card.';
  const expiry = expiryError(form.cardExpiry);
  if (expiry) errors.cardExpiry = expiry;
  const cvcLength = brand?.cvc ?? 3;
  if (digitsOnly(form.cardCvc).length !== cvcLength) errors.cardCvc = `Enter the ${cvcLength}-digit security code.`;
  return errors;
}

/* ------------------------------ Mobile accounts ----------------------------- */

/** "03001234567" → "0300-1234567" */
export const formatWalletNumber = (value) => {
  const digits = digitsOnly(value).slice(0, 11);
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
};

/** { walletNumber, cnic } → { field: message }. JazzCash also asks for the last 6 digits of the CNIC. */
export function validateWalletForm(form, method) {
  const errors = {};
  if (!/^03\d{9}$/.test(digitsOnly(form.walletNumber))) errors.walletNumber = 'Enter an 11-digit mobile number, e.g. 0300-1234567.';
  if (method === 'jazzcash' && !/^\d{6}$/.test(form.cnic)) errors.cnic = 'Enter the last 6 digits of your CNIC.';
  return errors;
}

/* ---------------------------------- Time ---------------------------------- */

/** 125 → "2:05" */
export const formatCountdown = (seconds) => {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
};