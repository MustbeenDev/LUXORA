
import { api } from './api';

/** Fetch marketplace products with their active seller listings. */
export async function fetchMarketplaceProducts(params = {}) {
  const query = new URLSearchParams(params).toString();
  const endpoint = query
    ? `/marketplace/products?${query}`
    : '/marketplace/products';

  return api.get(endpoint);
}

/** Fetch one marketplace product and its seller offers. */
export async function fetchMarketplaceProduct(productId) {
  return api.get(`/marketplace/products/${encodeURIComponent(productId)}`);
}
