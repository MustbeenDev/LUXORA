
import { api } from './api';

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });

  return query.toString();
};

const getData = (response) =>
  response?.data?.data ?? response?.data ?? response;

export async function fetchSellerDashboard() {
  return getData(await api.get('/seller/dashboard'));
}

export async function fetchSellerOrders(params = {}) {
  const query = buildQuery(params);
  return getData(
    await api.get(`/seller/orders${query ? `?${query}` : ''}`)
  );
}

export async function fetchSellerListings(params = {}) {
  const query = buildQuery(params);
  return getData(
    await api.get(`/seller/listings${query ? `?${query}` : ''}`)
  );
}

export async function fetchSellerCatalog(params = {}) {
  const query = buildQuery(params);
  return getData(
    await api.get(`/products${query ? `?${query}` : ''}`)
  );
}

export async function createSellerListing(payload) {
  return getData(await api.post('/seller/listings', payload));
}

export async function updateSellerListing(id, payload) {
  return getData(
    await api.patch(`/seller/listings/${encodeURIComponent(id)}`, payload)
  );
}

export async function updateSellerListingStatus(id, status) {
  return getData(
    await api.patch(
      `/seller/listings/${encodeURIComponent(id)}/status`,
      { status }
    )
  );
}
