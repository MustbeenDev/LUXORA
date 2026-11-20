import { CARD_BRANDS, COUNTRIES, DELIVERY_METHODS, PAYMENT_METHODS } from '../data/checkoutOptions';

const digitsOnly = (value = '') => value.replace(/\D/g, '');
const roundMoney = (value) => Math.round(value * 100) / 100;

/* ---------------------------------- Cards --------------------------------- */

export const detectCardBrand = (number) => {
  const digits = digitsOnly(number);
  return digits ? CARD_BRANDS.find((brand) => brand.pattern.test(digits)) ?? null : null;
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
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  if (endOfMonth < now) return 'This card has expired.';
  return null;
};

/* ------------------------------ Mobile wallets ----------------------------- */

/** "03001234567" → "0300-1234567" */
export const formatWalletNumber = (value) => {
  const digits = digitsOnly(value).slice(0, 11);
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
};

const isPakistaniMobile = (value) => /^03\d{9}$/.test(digitsOnly(value));

/* -------------------------------- Validation ------------------------------- */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Returns { fieldName: message } for every invalid field (empty object = valid). */
export function validateCheckout(form) {
  const errors = {};
  const required = (field, message) => {
    if (!String(form[field] ?? '').trim()) errors[field] = message;
  };

  // Contact
  if (!form.email.trim()) errors.email = 'Please enter your email address.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Please enter a valid email address.';
  const phoneDigits = digitsOnly(form.phone);
  if (!phoneDigits) errors.phone = 'Please enter your phone number.';
  else if (phoneDigits.length < 10 || phoneDigits.length > 15) errors.phone = 'Please enter a valid phone number.';

  // Address
  required('firstName', 'Please enter your first name.');
  required('lastName', 'Please enter your last name.');
  required('address', 'Please enter your street address.');
  required('city', 'Please enter your city.');
  required('province', form.country === 'PK' ? 'Please select your province.' : 'Please enter your state or province.');
  required('country', 'Please select your country.');
  if (form.postalCode.trim() && !/^[A-Za-z0-9 -]{3,10}$/.test(form.postalCode.trim())) {
    errors.postalCode = 'Please enter a valid postal code.';
  }

  // Payment
  if (form.payment === 'card') {
    const brand = detectCardBrand(form.cardNumber);
    const length = digitsOnly(form.cardNumber).length;
    if (!length) errors.cardNumber = 'Please enter your card number.';
    else if (!brand) errors.cardNumber = 'This card type is not supported.';
    else if (!brand.lengths.includes(length) || !passesLuhn(form.cardNumber)) {
      errors.cardNumber = 'Please check your card number.';
    }
    required('cardName', 'Please enter the name on the card.');
    const expiry = expiryError(form.cardExpiry);
    if (expiry) errors.cardExpiry = expiry;
    const cvcLength = brand?.cvc ?? 3;
    if (digitsOnly(form.cardCvc).length !== cvcLength) {
      errors.cardCvc = `Enter the ${cvcLength}-digit security code.`;
    }
  }

  if (form.payment === 'jazzcash' || form.payment === 'easypaisa') {
    if (!isPakistaniMobile(form.walletNumber)) {
      errors.walletNumber = 'Enter an 11-digit mobile number, e.g. 0300-1234567.';
    }
  }

  return errors;
}

/* ---------------------------------- Orders --------------------------------- */

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** e.g. "Tue, Nov 24 – Mon, Nov 30" */
export const getEtaWindow = ([minDays, maxDays], from = new Date()) => {
  const add = (days) => {
    const date = new Date(from);
    date.setDate(date.getDate() + days);
    return dateFormat.format(date);
  };
  return `${add(minDays)} – ${add(maxDays)}`;
};

export const getDeliveryMethod = (id) => DELIVERY_METHODS.find((method) => method.id === id) ?? DELIVERY_METHODS[0];

/** Delivery price: Standard follows the cart rule, others have a fixed price. */
export const getDeliveryCost = (methodId, cartShipping) => {
  const method = getDeliveryMethod(methodId);
  return method.price ?? cartShipping;
};

export const generateOrderId = () =>
  `LX-${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 10)}`;

/**
 * Builds the order record saved after "Place Order".
 * Card: only the brand and last 4 digits are kept — never the full number, expiry or CVC.
 */
export function buildOrder({ form, cartItems, cartTotals }) {
  const delivery = getDeliveryMethod(form.delivery);
  const shipping = getDeliveryCost(form.delivery, cartTotals.shipping);
  const payment = PAYMENT_METHODS.find((method) => method.id === form.payment);
  const brand = form.payment === 'card' ? detectCardBrand(form.cardNumber) : null;

  return {
    id: generateOrderId(),
    createdAt: new Date().toISOString(),
    contact: { email: form.email.trim(), phone: form.phone.trim() },
    shippingAddress: {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      address: form.address.trim(),
      apartment: form.apartment.trim(),
      city: form.city.trim(),
      province: form.province.trim(),
      postalCode: form.postalCode.trim(),
      country: COUNTRIES.find((country) => country.value === form.country)?.label ?? form.country,
    },
    notes: form.notes.trim(),
    delivery: { id: delivery.id, label: delivery.label, eta: getEtaWindow(delivery.days), cost: shipping },
    payment: {
      id: payment.id,
      label: payment.label,
      cardBrand: brand?.label ?? null,
      cardLast4: brand ? digitsOnly(form.cardNumber).slice(-4) : null,
      walletNumber: form.payment === 'jazzcash' || form.payment === 'easypaisa' ? formatWalletNumber(form.walletNumber) : null,
    },
    items: cartItems.map((item) => ({
      id: item.id,
      name: item.product.name,
      image: item.product.image,
      finishLabel: item.finishLabel,
      quantity: item.quantity,
      price: item.product.price,
    })),
    totals: {
      subtotal: cartTotals.subtotal,
      discount: cartTotals.discount,
      couponCode: cartTotals.couponActive ? cartTotals.coupon.code : null,
      shipping,
      total: roundMoney(cartTotals.subtotal - cartTotals.discount + shipping),
    },
  };
}