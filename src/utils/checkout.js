import { DELIVERY_METHODS } from '../data/checkoutOptions';

const digitsOnly = (value = '') => value.replace(/\D/g, '');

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

  if (!form.payment) errors.payment = 'Please choose a payment method.';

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

/**
 * What "Place Order" sends to the server (POST /api/orders). The server looks up the prices itself;
 * `expectedTotal` is the total the customer saw, so the order is refused if it would cost something else.
 * Only the payment method is sent: card and mobile-account details are entered on the payment page.
 */

export function buildOrderRequest({ form, cartItems, cartTotals, total }) {
  return {
    contact: {
      email: form.email.trim(),
      phone: form.phone.trim(),
    },
    shippingAddress: {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      address: form.address.trim(),
      apartment: form.apartment.trim(),
      city: form.city.trim(),
      province: form.province.trim(),
      postalCode: form.postalCode.trim(),
      country: form.country,
    },
    notes: form.notes.trim(),
    delivery: form.delivery,
    payment: { id: form.payment },

    items: cartItems.map((item) => ({
      id: item.id,
      finish: item.finish,
      quantity: item.quantity,
      ...(item.listingId
        ? { listingId: item.listingId }
        : {}),
    })),

    couponCode: cartTotals.couponActive
      ? cartTotals.coupon.code
      : null,

    expectedTotal: total,
  };
}
