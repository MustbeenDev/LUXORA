import { useCallback, useMemo } from 'react';
import { usePersistentState } from './usePersistentState';

/**
 * Product reviews, saved in this browser only (localStorage).
 * 👉 When you add a backend, load reviews from your API here and POST new ones in `addReview`.
 */
export function useReviews(productId) {
  const [allReviews, setAllReviews] = usePersistentState('luxora:reviews', {});
  const reviews = useMemo(() => allReviews[productId] ?? [], [allReviews, productId]);

  const addReview = useCallback(
    ({ name, rating, title, comment }) => {
      const review = {
        id: `${productId}-${Date.now()}`,
        name: name.trim(),
        rating,
        title: title.trim(),
        comment: comment.trim(),
        date: new Date().toISOString(),
      };
      setAllReviews((prev) => ({ ...prev, [productId]: [review, ...(prev[productId] ?? [])] }));
    },
    [productId, setAllReviews],
  );

  const summary = useMemo(() => {
    const count = reviews.length;
    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    const distribution = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: reviews.filter((review) => review.rating === stars).length,
    }));
    return { count, average: count ? total / count : 0, distribution };
  }, [reviews]);

  return { reviews, addReview, ...summary };
}