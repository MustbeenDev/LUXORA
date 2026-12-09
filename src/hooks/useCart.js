import { useCallback, useMemo } from 'react';
import { getFinishLabel, getDefaultFinish } from '../utils/product';
import { getEffectivePrice } from '../utils/offers';
import { usePersistentState } from './usePersistentState';

/** One cart line per product + finish, e.g. "2:beige". */
export const getCartKey = (productId, finish) => `${productId}:${finish}`;

/** Cart + wishlist state, persisted to localStorage. */
export function useCart(products, { initialCart = [], initialWishlist = [] } = {}) {
  const [cartEntries, setCartEntries] = usePersistentState('luxora:cart', initialCart);
  const [wishlistIds, setWishlistIds] = usePersistentState('luxora:wishlist', initialWishlist);

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  // Fills in a missing finish (older saved carts) so every line has a stable key.
  const normalize = useCallback(
    (entry) => {
      const product = productById.get(entry.id);
      if (!product) return null;
      const finish = entry.finish ?? getDefaultFinish(product);
      return { id: entry.id, finish, quantity: entry.quantity, key: getCartKey(entry.id, finish) };
    },
    [productById],
  );

  const normalizedEntries = useMemo(
    () => cartEntries.map(normalize).filter(Boolean),
    [cartEntries, normalize],
  );

  const addToCart = useCallback(
    (productId, quantity = 1, finish) => {
      const product = productById.get(productId);
      if (!product) return;
      const stockQuantity = Number.isInteger(product.stockQuantity) ? product.stockQuantity : (product.inStock ? 25 : 0);
      if (!product.inStock || stockQuantity <= 0) return;

      const chosenFinish = finish ?? getDefaultFinish(product);
      const key = getCartKey(productId, chosenFinish);

      setCartEntries((prev) => {
        const entries = prev.map(normalize).filter(Boolean);
        const existingTotal = entries
          .filter((entry) => entry.id === productId)
          .reduce((sum, entry) => sum + entry.quantity, 0);
        const existing = entries.find((entry) => entry.key === key);
        const requested = Math.max(1, Math.floor(Number(quantity) || 1));
        const allowedQuantity = Math.min(requested, Math.max(0, stockQuantity - existingTotal));
        if (allowedQuantity <= 0) return entries;

        if (existing) {
          return entries.map((entry) =>
            entry.key === key ? { ...entry, quantity: entry.quantity + allowedQuantity } : entry,
          );
        }
        return [...entries, { id: productId, finish: chosenFinish, quantity: allowedQuantity, key }];
      });
    },
    [productById, normalize, setCartEntries],
  );

  const updateQuantity = useCallback(
    (key, quantity) => {
      setCartEntries((prev) => {
        const entries = prev.map(normalize).filter(Boolean);
        const target = entries.find((entry) => entry.key === key);
        if (!target) return entries;
        const product = productById.get(target.id);
        const stockQuantity = Number.isInteger(product?.stockQuantity) ? product.stockQuantity : (product?.inStock ? 25 : 0);
        const othersTotal = entries
          .filter((entry) => entry.id === target.id && entry.key !== key)
          .reduce((sum, entry) => sum + entry.quantity, 0);
        const allowed = Math.max(1, Math.min(stockQuantity - othersTotal, quantity));
        return quantity <= 0
          ? entries.filter((entry) => entry.key !== key)
          : entries.map((entry) => (entry.key === key ? { ...entry, quantity: allowed } : entry));
      });
    },
    [normalize, productById, setCartEntries],
  );

  const removeFromCart = useCallback(
    (key) =>
      setCartEntries((prev) => prev.map(normalize).filter((entry) => entry && entry.key !== key)),
    [normalize, setCartEntries],
  );

  const toggleWishlist = useCallback(
    (productId) =>
      setWishlistIds((prev) =>
        prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
      ),
    [setWishlistIds],
  );

  const cartItems = useMemo(
    () =>
      normalizedEntries.map((entry) => ({
        ...entry,
        finishLabel: getFinishLabel(entry.finish),
        product: productById.get(entry.id),
      })),
    [normalizedEntries, productById],
  );

  const wishlistItems = useMemo(
    () => wishlistIds.map((id) => productById.get(id)).filter(Boolean),
    [wishlistIds, productById],
  );

  return useMemo(
    () => ({
      cartItems,
      cartCount: cartItems.reduce((sum, item) => sum + item.quantity, 0),
      cartSubtotal: cartItems.reduce((sum, item) => sum + item.quantity * getEffectivePrice(item.product), 0),
      addToCart,
      updateQuantity,
      removeFromCart,
      wishlistItems,
      wishlistCount: wishlistItems.length,
      isWishlisted: (productId) => wishlistIds.includes(productId),
      toggleWishlist,
    }),
    [cartItems, addToCart, updateQuantity, removeFromCart, wishlistItems, wishlistIds, toggleWishlist],
  );
}