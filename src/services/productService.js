import { api } from './api';

export async function fetchProducts() {
  const { products, nextId } = await api.get('/products');
  return { products, nextId };
}

export async function createProduct(details) {
  const { product } = await api.post('/admin/products', details);
  return product;
}

export async function updateProduct(productId, changes) {
  const { product } = await api.patch(`/admin/products/${productId}`, changes);
  return product;
}

export async function deleteProduct(productId) {
  await api.delete(`/admin/products/${productId}`);
}