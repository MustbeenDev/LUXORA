/** Checks for data sent by the website. The same rules as the forms in src/utils/validation.js. */
import { ApiError } from './ApiError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const PASSWORD_RULE = 'At least 8 characters, including a letter and a number.';

/** Trimmed string, or '' for anything that isn't a string. */
export const text = (value) => (typeof value === 'string' ? value.trim() : '');

export const normalizeEmail = (value) => text(value).toLowerCase();

export const isEmail = (value) => value.length <= 254 && EMAIL_PATTERN.test(value);

/** 10–15 digits (spaces, dashes and + are fine). */
export const isPhone = (value) => {
  const digits = value.replace(/\D/g, '').length;
  return digits >= 10 && digits <= 15 && /^[\d\s()+-]+$/.test(value);
};

/** Returns a message when the password isn't strong enough, otherwise null. */
export function passwordProblem(password) {
  if (typeof password !== 'string' || !password) return 'Please enter a password.';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return PASSWORD_RULE;
  if (Buffer.byteLength(password) > 72) return 'Please use a shorter password (72 characters at most).';
  return null;
}

/** Throws a 400 error when `errors` has any message. The first message becomes the main one. */
export function assertValid(errors) {
  const messages = Object.values(errors).filter(Boolean);
  if (messages.length) throw new ApiError(400, messages[0], errors);
}

/**
 * Name, email and phone shared by sign-up and the profile page.
 * `moreErrors` (e.g. a password problem) are reported together with these fields.
 */
export function checkPersonalDetails(body, moreErrors = {}) {
  const details = {
    firstName: text(body.firstName),
    lastName: text(body.lastName),
    email: normalizeEmail(body.email),
    phone: text(body.phone),
  };
  const errors = {};
  if (!details.firstName) errors.firstName = 'Please enter your first name.';
  else if (details.firstName.length > 50) errors.firstName = 'Please use 50 characters or fewer.';
  if (!details.lastName) errors.lastName = 'Please enter your last name.';
  else if (details.lastName.length > 50) errors.lastName = 'Please use 50 characters or fewer.';
  if (!details.email) errors.email = 'Please enter your email address.';
  else if (!isEmail(details.email)) errors.email = 'Please enter a valid email address.';
  if (details.phone && !isPhone(details.phone)) errors.phone = 'Please enter a valid phone number.';
  assertValid({ ...errors, ...moreErrors });
  return details;
}

const ADDRESS_LIMITS = {
  label: 20,
  firstName: 50,
  lastName: 50,
  phone: 20,
  country: 2,
  address: 120,
  apartment: 60,
  city: 60,
  province: 60,
  postalCode: 10,
};

/** One address-book entry. Returns the cleaned address or throws a 400 error. */
export function checkAddress(raw = {}) {
  const address = Object.fromEntries(Object.keys(ADDRESS_LIMITS).map((field) => [field, text(raw[field])]));
  address.country = (address.country || 'PK').toUpperCase();
  address.label = address.label || 'Home';
  address.isDefault = raw.isDefault === true;

  const errors = {};
  const required = (field, message) => {
    if (!address[field]) errors[field] = message;
  };
  required('firstName', 'Please enter a first name.');
  required('lastName', 'Please enter a last name.');
  required('address', 'Please enter the street address.');
  required('city', 'Please enter the city.');
  required('province', 'Please enter the province.');
  if (!address.phone) errors.phone = 'Please enter a phone number.';
  else if (!isPhone(address.phone)) errors.phone = 'Please enter a valid phone number.';
  if (address.postalCode && !/^[A-Za-z0-9 -]{3,10}$/.test(address.postalCode)) {
    errors.postalCode = 'Please enter a valid postal code.';
  }
  if (!/^[A-Z]{2}$/.test(address.country)) errors.country = 'Please choose a country.';
  Object.entries(ADDRESS_LIMITS).forEach(([field, max]) => {
    if (!errors[field] && address[field].length > max) errors[field] = `Please use ${max} characters or fewer.`;
  });
  assertValid(errors);
  return address;
}