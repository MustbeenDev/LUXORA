/**
 * Account service — sign-in, profile, password and addresses, handled by the server
 * (routes in server/src/routes/index.js).
 *
 * The server keeps the login in a secure httpOnly cookie, so no password or token is stored
 * in the browser.
 */
import { api } from './api';

/** The signed-in user, or null for guests. Called once when the site opens. */
export async function fetchSession() {
  const { user } = await api.get('/auth/session');
  return user;
}

export async function register({ firstName, lastName, email, phone, password }) {
  const { user } = await api.post('/auth/register', { firstName, lastName, email, phone, password });
  return user;
}

export async function registerSeller({ firstName, lastName, email, phone, password, storeName = '' }) {
  const { user } = await api.post('/auth/seller-register', {
    firstName,
    lastName,
    email,
    phone,
    password,
    storeName,
  });
  return user;
}

export async function activateSeller({ email, password }) {
  const { user } = await api.post('/auth/seller-activate', { email, password });
  return user;
}

export async function login({ email, password, remember = true }) {
  const { user } = await api.post('/auth/login', { email, password, remember });
  return user;
}

/** Signs in only if the account has the admin role (checked by the server). */
export async function adminLogin({ email, password, remember = true }) {
  const { user } = await api.post('/auth/admin-login', { email, password, remember });
  return user;
}

export async function sellerLogin({ email, password, remember = true }) {
  const { user } = await api.post('/auth/seller-login', { email, password, remember });
  return user;
}
export async function supplierLogin({ email, password, remember = true }) {
  const { user } = await api.post('/auth/supplier-login', {
    email,
    password,
    remember,
  });
  return user;
}
export async function logout() {
  await api.post('/auth/logout');
}

/** Emails a reset link if the email has an account. Answers the same either way, so the page never reveals it. */
export async function requestPasswordReset(email) {
  await api.post('/auth/forgot-password', { email });
  return { email: email.trim().toLowerCase() };
}

/** The email a reset link belongs to. Throws (status 400) when the link has expired or was already used. */
export async function checkResetToken(token) {
  const { email } = await api.post('/auth/reset-password/check', { token });
  return email;
}

/** Saves the new password from the emailed link and signs in. Other devices are signed out. */
export async function resetPassword(token, password) {
  const { user } = await api.post('/auth/reset-password', { token, password });
  return user;
}

/* --------------------------------- Profile -------------------------------- */

export async function updateProfile({ firstName, lastName, email, phone, gender, bio, jobTitle, profilePicture }) {
  const { user } = await api.patch('/account/profile', {
    firstName,
    lastName,
    email,
    phone,
    gender,
    bio,
    jobTitle,
    profilePicture,
  });
  return user;
}

/** Other devices are signed out; this one stays signed in. */
export async function changePassword(currentPassword, newPassword) {
  const { user } = await api.patch('/account/password', { currentPassword, newPassword });
  return user;
}

/** Saves the full address list; the server keeps exactly one address as the default. */
export async function saveAddresses(addresses) {
  const { user } = await api.put('/account/addresses', { addresses });
  return user;
}

/* ---------------------------------- Admin --------------------------------- */

let customers = [];

/**
 * Loads registered customer accounts from the server (the admin panel does this when it opens).
 * 👉 A later backend batch moves the whole Customers page to the server.
 */
export async function loadCustomers() {
  ({ customers } = await api.get('/admin/customers'));
  return customers;
}

/** Registered customers loaded by loadCustomers(). */
export const getCustomers = () => customers;

/** Admin-only store logo update. */
export async function saveStoreLogo(logo) {
  const { settings } = await api.patch('/admin/settings/logo', { logo });
  window.dispatchEvent(new CustomEvent('luxora-store-logo-updated', { detail: { logo } }));
  return settings;
}