import { useCallback, useEffect, useMemo, useState } from 'react';
import * as contentService from '../services/contentService';

/**
 * Reviews of one product, loaded from the server.
 * Returns { reviews, loading, error, addReview, removeReview, count, average, distribution }.
 */
export function useReviews(productId) {
  // { productId, reviews, error } — kept per product so another product's reviews never show.
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    let active = true;
    contentService
      .fetchReviews(productId)
      .then((reviews) => active && setLoaded({ productId, reviews, error: '' }))
      .catch((error) => active && setLoaded({ productId, reviews: [], error: error.message }));
    return () => {
      active = false;
    };
  }, [productId]);

  const current = loaded?.productId === productId ? loaded : null;
  const reviews = useMemo(() => current?.reviews ?? [], [current]);

  /** Saves a review on the server (it shows straight away). Throws the server's error. */
  const addReview = useCallback(
    async (form) => {
      const review = await contentService.addReview(productId, form);
      setLoaded((prev) => ({ productId, reviews: [review, ...(prev?.productId === productId ? prev.reviews : [])], error: '' }));
      return review;
    },
    [productId],
  );

  /** Admin: removes a review. */
  const removeReview = useCallback(
    async (id) => {
      try {
        await contentService.deleteReview(id);
      } catch (error) {
        if (error.status !== 404) throw error; // 404 = already removed
      }
      setLoaded((prev) => (prev ? { ...prev, reviews: prev.reviews.filter((review) => review.id !== id) } : prev));
    },
    [],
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

  return { reviews, loading: !current, error: current?.error ?? '', addReview, removeReview, ...summary };
}