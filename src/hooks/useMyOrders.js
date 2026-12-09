import { useEffect, useState } from 'react';
import { fetchMyOrders } from '../services/orderService';

/**
 * The signed-in customer's orders, loaded from the server: { orders, loading, error }.
 * Only orders placed while signed in to the account are included. Pass `false` to skip (guests).
 */
export function useMyOrders(enabled = true) {
  const [state, setState] = useState({ orders: [], loading: enabled, error: '' });

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    fetchMyOrders()
      .then((orders) => active && setState({ orders, loading: false, error: '' }))
      .catch((error) => active && setState({ orders: [], loading: false, error: error.message }));
    return () => {
      active = false;
    };
  }, [enabled]);

  return state;
}