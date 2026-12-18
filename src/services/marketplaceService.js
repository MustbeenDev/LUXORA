
import { api } from './api';

export async function fetchMarketplaceProducts(params = {}) {
  const query = new URLSearchParams(params).toString();
  const endpoint = query
    ? `/marketplace/products?${query}`
    : '/marketplace/products';

  return api.get(endpoint);
}

export async function fetchMarketplaceProduct(productId) {
  return api.get(`/marketplace/products/${encodeURIComponent(productId)}`);
}
