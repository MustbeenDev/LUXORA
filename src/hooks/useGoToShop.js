import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useShop } from './useShop';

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