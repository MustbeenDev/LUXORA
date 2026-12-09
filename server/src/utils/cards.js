/**
 * Card number checks for the payment page (same rules as src/utils/payment.js on the website).
 * The full card number is only checked here — it is never saved: orders keep the brand and last 4 digits.
 */

// Brand from the first digits; the allowed lengths and security-code length.
const BRANDS = [
  { label: 'American Express', pattern: /^3[47]/, lengths: [15], cvc: 4 },
  { label: 'Visa', pattern: /^4/, lengths: [13, 16, 19], cvc: 3 },
  { label: 'Mastercard', pattern: /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/, lengths: [16], cvc: 3 },
  { label: 'UnionPay', pattern: /^62/, lengths: [16, 17, 18, 19], cvc: 3 },
  { label: 'Discover', pattern: /^(6011|65|64[4-9])/, lengths: [16, 19], cvc: 3 },
  { label: 'JCB', pattern: /^35(2[89]|[3-8]\d)/, lengths: [16, 17, 18, 19], cvc: 3 },
];

export const digitsOnly = (value) => String(value ?? '').replace(/\D/g, '');

export const detectCardBrand = (number) => {
  const digits = digitsOnly(number);
  return digits ? (BRANDS.find((brand) => brand.pattern.test(digits)) ?? null) : null;
};

/** The checksum every card number passes. */
export function passesLuhn(number) {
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
}

/** Problems with the card form, field names as on the payment page ({} = fine). */
export function checkCard({ number, name, expiry, cvc }, now = new Date()) {
  const errors = {};
  const digits = digitsOnly(number);
  const brand = detectCardBrand(digits);
  if (!digits) errors.cardNumber = 'Please enter your card number.';
  else if (!brand) errors.cardNumber = 'This card type is not supported.';
  else if (!brand.lengths.includes(digits.length) || !passesLuhn(digits)) errors.cardNumber = 'Please check your card number.';

  if (!String(name ?? '').trim()) errors.cardName = 'Please enter the name on the card.';
  else if (String(name).trim().length > 60) errors.cardName = 'Please use 60 characters or fewer.';

  const match = /^(\d{2})\/(\d{2})$/.exec(String(expiry ?? '').trim());
  if (!match) errors.cardExpiry = 'Enter the expiry date as MM/YY.';
  else {
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) errors.cardExpiry = 'Enter a valid month (01–12).';
    else if (new Date(year, month, 0, 23, 59, 59) < now) errors.cardExpiry = 'This card has expired.';
  }

  const cvcLength = brand?.cvc ?? 3;
  if (digitsOnly(cvc).length !== cvcLength || String(cvc).length !== cvcLength) {
    errors.cardCvc = `Enter the ${cvcLength}-digit security code.`;
  }
  return { errors, brand, digits };
}