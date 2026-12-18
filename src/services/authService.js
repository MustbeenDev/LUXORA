import { api } from './api';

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

export async function requestPasswordReset(email) {
  await api.post('/auth/forgot-password', { email });
  return { email: email.trim().toLowerCase() };
}

export async function checkResetToken(token) {
  const { email } = await api.post('/auth/reset-password/check', { token });
  return email;
}

export async function resetPassword(token, password) {
  const { user } = await api.post('/auth/reset-password', { token, password });
  return user;
}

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

export async function changePassword(currentPassword, newPassword) {
  const { user } = await api.patch('/account/password', { currentPassword, newPassword });
  return user;
}

export async function saveAddresses(addresses) {
  const { user } = await api.put('/account/addresses', { addresses });
  return user;
}

let customers = [];

export async function loadCustomers() {
  ({ customers } = await api.get('/admin/customers'));
  return customers;
}

export const getCustomers = () => customers;

export async function saveStoreLogo(logo) {
  const { settings } = await api.patch('/admin/settings/logo', { logo });
  window.dispatchEvent(new CustomEvent('luxora-store-logo-updated', { detail: { logo } }));
  return settings;
}