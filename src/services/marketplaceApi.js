/**
 * Marketplace API calls used by the Admin panel, the Seller (Store Owner) Portal and the
 * Supplier Portal. Every route is protected on the server; these helpers only build the URLs.
 */
import { api } from './api';

export const toQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') query.set(key, String(value));
  });
  const text = query.toString();
  return text ? `?${text}` : '';
};

const id = (value) => encodeURIComponent(value);

/* ------------------------------- Categories ------------------------------- */
export const fetchPublicCategories = () => api.get('/categories');

export const adminCategories = {
  list: (params) => api.get(`/admin/categories${toQuery(params)}`),
  create: (data) => api.post('/admin/categories', data),
  update: (categoryId, data) => api.patch(`/admin/categories/${id(categoryId)}`, data),
  review: (categoryId, approvalStatus, reason = '') =>
    api.patch(`/admin/categories/${id(categoryId)}/approval`, { approvalStatus, reason }),
  remove: (categoryId) => api.delete(`/admin/categories/${id(categoryId)}`),
  products: (categoryId) => api.get(`/admin/categories/${id(categoryId)}/products`),
};

export const supplierCategories = {
  list: () => api.get('/supplier/categories'),
  create: (data) => api.post('/supplier/categories', data),
  update: (categoryId, data) => api.patch(`/supplier/categories/${id(categoryId)}`, data),
};

/* ---------------------------- Supplier products --------------------------- */
export const supplierProducts = {
  list: (params) => api.get(`/supplier/products${toQuery(params)}`),
  get: (productId) => api.get(`/supplier/products/${id(productId)}`),
  create: (data) => api.post('/supplier/products', data),
  update: (productId, data) => api.patch(`/supplier/products/${id(productId)}`, data),
  setStock: (productId, availableQuantity, expectedQuantity) =>
    api.patch(`/supplier/products/${id(productId)}/stock`, { availableQuantity, expectedQuantity }),
  setStatus: (productId, status) => api.patch(`/supplier/products/${id(productId)}/status`, { status }),
};

export const adminSupplierProducts = {
  list: (params) => api.get(`/admin/supplier-products${toQuery(params)}`),
  review: (productId, data) => api.patch(`/admin/supplier-products/${id(productId)}/review`, data),
};

/* ----------------------- Supplier orders & analytics ---------------------- */
export const supplierOrders = {
  list: (params) => api.get(`/supplier/orders${toQuery(params)}`),
  get: (orderId) => api.get(`/supplier/orders/${id(orderId)}`),
  updateFulfillment: (orderId, status, note = '') =>
    api.patch(`/supplier/orders/${id(orderId)}/fulfillment`, { status, note }),
  productAnalytics: (params) => api.get(`/supplier/analytics/products${toQuery(params)}`),
  monthly: (months = 12) => api.get(`/supplier/analytics/monthly?months=${months}`),
  demand: (params) => api.get(`/supplier/marketplace-demand${toQuery(params)}`),
  dashboard: () => api.get('/supplier/dashboard'),
};

/* ------------------------------ Store Owner ------------------------------- */
export const sellerApi = {
  dashboard: () => api.get('/seller/dashboard'),
  orders: (params) => api.get(`/seller/orders${toQuery(params)}`),
  order: (orderNumber) => api.get(`/seller/orders/${id(orderNumber)}`),
  updateOrderStatus: (orderNumber, data) => api.patch(`/seller/orders/${id(orderNumber)}/status`, data),
  earnings: () => api.get('/seller/earnings'),
  storeProfile: () => api.get('/seller/store-profile'),
  saveStoreProfile: (data) => api.put('/seller/store-profile', data),
  supplyCatalog: (params) => api.get(`/seller/supply-catalog${toQuery(params)}`),
  purchases: (params) => api.get(`/seller/purchases${toQuery(params)}`),
  purchase: (purchaseId) => api.get(`/seller/purchases/${id(purchaseId)}`),
  createPurchase: (data) => api.post('/seller/purchases', data),
  receivePurchase: (purchaseId) => api.post(`/seller/purchases/${id(purchaseId)}/receive`),
  cancelPurchase: (purchaseId, reason = '') => api.patch(`/seller/purchases/${id(purchaseId)}/cancel`, { reason }),
  payPurchase: (purchaseId, data) => api.post(`/seller/purchases/${id(purchaseId)}/payments`, data),
};

/* ------------------------- Admin: marketplace management ------------------ */
export const adminStoreOwners = {
  list: (params) => api.get(`/admin/store-owners${toQuery(params)}`),
  get: (sellerId) => api.get(`/admin/store-owners/${id(sellerId)}`),
  setStatus: (sellerId, status, reason = '') => api.patch(`/admin/store-owners/${id(sellerId)}/status`, { status, reason }),
  payout: (sellerId, data) => api.post(`/admin/store-owners/${id(sellerId)}/payouts`, data),
};

export const adminMarketplaceSettings = {
  get: () => api.get('/admin/marketplace-settings'),
  save: (data) => api.put('/admin/marketplace-settings', data),
};

/* --------------------------------- Shared --------------------------------- */
export const formatMoney = (value) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);

export const formatDay = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const statusLabel = (value = '') =>
  String(value || '—')
    .replaceAll('_', ' ')
    .replace(/^\w/, (letter) => letter.toUpperCase());