import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useShop } from './useShop';

/**
 * Opens the shop page (/shop) scrolled to the products,
 * optionally applying a filter/sort first, e.g. { type: 'category', value: 'bedroom' }.
 */
export function useGoToShop() {
  const { applyQuickAction } = useShop();
  const navigate = useNavigate();

  return useCallback(
    (action) => {
      if (action) applyQuickAction(action);
      navigate('/shop', { state: { scrollTo: 'products' } });
    },
    [applyQuickAction, navigate],
  );
}