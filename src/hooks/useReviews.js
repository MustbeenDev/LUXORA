import { useCallback, useEffect, useMemo, useState } from 'react';
import * as contentService from '../services/contentService';

export function useReviews(productId) {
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

  const addReview = useCallback(
    async (form) => {
      const review = await contentService.addReview(productId, form);
      setLoaded((prev) => ({ productId, reviews: [review, ...(prev?.productId === productId ? prev.reviews : [])], error: '' }));
      return review;
    },
    [productId],
  );

  const removeReview = useCallback(
    async (id) => {
      try {
        await contentService.deleteReview(id);
      } catch (error) {
        if (error.status !== 404) throw error;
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