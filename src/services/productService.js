/**
 * Products — stored on the server (routes in server/src/routes/index.js).
 * Anyone can read them; only an admin can add, change or delete them (checked by the server).
 */
import { api } from './api';

/** Every product, plus the id the next new product will probably get. */
export async function fetchProducts() {
  const { products, nextId } = await api.get('/products');
  return { products, nextId };
}

/** Returns the saved product with its new id. Server errors come back with `fields` for the product form. */
export async function createProduct(details) {
  const { product } = await api.post('/admin/products', details);
  return product;
}

/** Send only what changes, e.g. updateProduct(7, { inStock: false }). Returns the saved product. */
export async function updateProduct(productId, changes) {
  const { product } = await api.patch(`/admin/products/${productId}`, changes);
  return product;
}

export async function deleteProduct(productId) {
  await api.delete(`/admin/products/${productId}`);
}