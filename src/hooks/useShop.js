import { useContext } from 'react';
import { ShopContext } from '../Context/ShopContext';

export function useShop() {
  const value = useContext(ShopContext);

  if (!value) {
    throw new Error('useShop must be used within ShopProvider');
  }

  return value;
}