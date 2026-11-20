import { useEffect, useMemo } from 'react';
import { usePersistentState } from './usePersistentState';

const MAX_ITEMS = 8;

/** Records the current product and returns the other recently viewed products (newest first). */
export function useRecentlyViewed(productId, products, limit = 4) {
  const [recentIds, setRecentIds] = usePersistentState('luxora:recently-viewed', []);

  useEffect(() => {
    if (!productId) return;
    setRecentIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, MAX_ITEMS));
  }, [productId, setRecentIds]);

  return useMemo(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    return recentIds
      .filter((id) => id !== productId)
      .map((id) => byId.get(id))
      .filter(Boolean)
      .slice(0, limit);
  }, [recentIds, productId, products, limit]);
}