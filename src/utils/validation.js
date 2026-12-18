const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (value = '') => EMAIL_PATTERN.test(value.trim());

export const isValidPhone = (value = '') => {
  const digits = value.replace(/\D/g, '');
  return digits.length === 0 || (digits.length >= 10 && digits.length <= 15);
};

export const PASSWORD_RULE = 'At least 8 characters, including a letter and a number.';

export function validatePassword(password = '') {
  if (!password) return 'Please enter a password.';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return PASSWORD_RULE;
  return null;
}

export function getPasswordStrength(password = '') {
  if (!password) return { score: 0, label: '' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score] };
}

export function validateAddress(address) {
  const errors = {};
  const required = (field, message) => {
    if (!String(address[field] ?? '').trim()) errors[field] = message;
  };
  required('firstName', 'Please enter a first name.');
  required('lastName', 'Please enter a last name.');
  required('address', 'Please enter the street address.');
  required('city', 'Please enter the city.');
  required('province', address.country === 'PK' ? 'Please select a province.' : 'Please enter the state or province.');
  if (!address.phone.trim()) errors.phone = 'Please enter a phone number.';
  else if (!isValidPhone(address.phone)) errors.phone = 'Please enter a valid phone number.';
  if (address.postalCode.trim() && !/^[A-Za-z0-9 -]{3,10}$/.test(address.postalCode.trim())) {
    errors.postalCode = 'Please enter a valid postal code.';
  }
  return errors;
}