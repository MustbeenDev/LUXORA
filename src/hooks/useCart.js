
import { useCallback, useMemo } from 'react';
import { getFinishLabel, getDefaultFinish } from '../utils/product';
import { getEffectivePrice } from '../utils/offers';
import { usePersistentState } from './usePersistentState';

/** One cart line per product + finish + seller listing. */
export const getCartKey = (productId, finish, listingId = null) =>
  `${productId}:${finish}:${listingId || 'default'}`;

function getSellerId(value) {
  if (!value) return null;

  return typeof value === 'object'
    ? value._id ?? value.id ?? null
    : value;
}

function toValidNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeQuantity(value) {
  return Math.max(1, Math.floor(Number(value) || 1));
}

function getProductStock(product) {
  if (!product) return 0;

  if (Number.isInteger(product.stockQuantity)) {
    return Math.max(0, product.stockQuantity);
  }

  return product.inStock ? 25 : 0;
}

export function useCart(
  products,
  { initialCart = [], initialWishlist = [] } = {},
) {
  const [cartEntries, setCartEntries] = usePersistentState(
    'luxora:cart',
    initialCart,
  );

  const [wishlistIds, setWishlistIds] = usePersistentState(
    'luxora:wishlist',
    initialWishlist,
  );

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const normalize = useCallback(
    (entry) => {
      const product = productById.get(entry.id);

      if (!product) return null;

      const finish = entry.finish ?? getDefaultFinish(product);
      const listingId = entry.listingId ?? entry.sellerListingId ?? null;

      const listingPrice = toValidNumber(entry.listingPrice);
      const stockQuantity = toValidNumber(entry.stockQuantity);

      return {
        id: entry.id,
        finish,
        listingId,
        sellerId: getSellerId(entry.sellerId),
        sellerName: entry.sellerName ?? null,

        listingPrice:
          listingId && listingPrice !== null && listingPrice >= 0
            ? listingPrice
            : null,

        listingOffer: entry.listingOffer ?? null,

        stockQuantity:
          listingId && stockQuantity !== null
            ? Math.max(0, stockQuantity)
            : null,

        quantity: normalizeQuantity(entry.quantity),
        key: getCartKey(entry.id, finish, listingId),
      };
    },
    [productById],
  );

  const normalizedEntries = useMemo(
    () => cartEntries.map(normalize).filter(Boolean),
    [cartEntries, normalize],
  );

  const addToCart = useCallback(
    (productId, quantity = 1, finish, listing = null) => {
      const product = productById.get(productId);

      if (!product) return;

      const listingId =
        typeof listing === 'string'
          ? listing
          : listing?.listingId ?? listing?._id ?? listing?.id ?? null;

      const seller =
        typeof listing === 'object' ? listing?.seller : null;

      const sellerId =
        typeof listing === 'object'
          ? getSellerId(listing?.sellerId ?? seller)
          : null;

      const rawPrice =
        typeof listing === 'object'
          ? toValidNumber(listing?.price)
          : null;

      const listingPrice =
        listingId && rawPrice !== null && rawPrice >= 0
          ? rawPrice
          : null;

      const listingOffer = listingId
        ? listing?.offer ?? null
        : null;

      const sellerName = listingId
        ? listing?.sellerName ?? seller?.name ?? null
        : null;

      const rawStock =
        typeof listing === 'object'
          ? toValidNumber(listing?.stockQuantity)
          : null;

      const stockQuantity = listingId
        ? Math.max(0, rawStock ?? 0)
        : getProductStock(product);

      if (stockQuantity <= 0) return;
      if (listingId && listingPrice === null) return;
      if (!listingId && product.inStock === false) return;

      const chosenFinish = finish ?? getDefaultFinish(product);
      const key = getCartKey(productId, chosenFinish, listingId);

      const requested = normalizeQuantity(quantity);

      setCartEntries((prev) => {
        const entries = prev.map(normalize).filter(Boolean);

        const existingTotal = entries
          .filter(
            (entry) =>
              entry.id === productId &&
              entry.listingId === listingId,
          )
          .reduce((sum, entry) => sum + entry.quantity, 0);

        const existing = entries.find((entry) => entry.key === key);

        const allowedQuantity = Math.min(
          requested,
          Math.max(0, stockQuantity - existingTotal),
        );

        if (allowedQuantity <= 0) return entries;

        if (existing) {
          return entries.map((entry) =>
            entry.key === key
              ? {
                  ...entry,
                  quantity: entry.quantity + allowedQuantity,
                  sellerId,
                  sellerName,
                  listingPrice,
                  listingOffer,
                  stockQuantity,
                }
              : entry,
          );
        }

        return [
          ...entries,
          {
            id: productId,
            finish: chosenFinish,
            listingId,
            sellerId,
            sellerName,
            listingPrice,
            listingOffer,
            stockQuantity,
            quantity: allowedQuantity,
            key,
          },
        ];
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

        const requested = Number(quantity);

        if (!Number.isFinite(requested) || requested <= 0) {
          return entries.filter((entry) => entry.key !== key);
        }

        const product = productById.get(target.id);

        const stockQuantity =
          target.listingId && target.stockQuantity !== null
            ? target.stockQuantity
            : getProductStock(product);

        const othersTotal = entries
          .filter(
            (entry) =>
              entry.id === target.id &&
              entry.listingId === target.listingId &&
              entry.key !== key,
          )
          .reduce((sum, entry) => sum + entry.quantity, 0);

        const allowed = Math.min(
          normalizeQuantity(requested),
          Math.max(0, stockQuantity - othersTotal),
        );

        if (allowed <= 0) {
          return entries.filter((entry) => entry.key !== key);
        }

        return entries.map((entry) =>
          entry.key === key
            ? { ...entry, quantity: allowed }
            : entry,
        );
      });
    },
    [normalize, productById, setCartEntries],
  );

  const removeFromCart = useCallback(
    (key) =>
      setCartEntries((prev) =>
        prev
          .map(normalize)
          .filter((entry) => entry && entry.key !== key),
      ),
    [normalize, setCartEntries],
  );

  const toggleWishlist = useCallback(
    (productId) =>
      setWishlistIds((prev) =>
        prev.includes(productId)
          ? prev.filter((id) => id !== productId)
          : [...prev, productId],
      ),
    [setWishlistIds],
  );

  const cartItems = useMemo(
    () =>
      normalizedEntries.map((entry) => {
        const product = productById.get(entry.id);

        const pricingProduct =
          entry.listingId && entry.listingPrice !== null
            ? {
                ...product,
                price: entry.listingPrice,
                offer: entry.listingOffer,
              }
            : product;

        const unitPrice = getEffectivePrice(pricingProduct);

        return {
          ...entry,
          product,
          finishLabel: getFinishLabel(entry.finish),
          unitPrice,
          lineTotal: unitPrice * entry.quantity,
        };
      }),
    [normalizedEntries, productById],
  );

  const wishlistItems = useMemo(
    () =>
      wishlistIds
        .map((id) => productById.get(id))
        .filter(Boolean),
    [wishlistIds, productById],
  );

  return useMemo(
    () => ({
      cartItems,
      cartCount: cartItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      ),
      cartSubtotal: cartItems.reduce(
        (sum, item) => sum + item.lineTotal,
        0,
      ),
      addToCart,
      updateQuantity,
      removeFromCart,
      wishlistItems,
      wishlistCount: wishlistItems.length,
      isWishlisted: (productId) => wishlistIds.includes(productId),
      toggleWishlist,
    }),
    [
      cartItems,
      addToCart,
      updateQuantity,
      removeFromCart,
      wishlistItems,
      wishlistIds,
      toggleWishlist,
    ],
  );
}
