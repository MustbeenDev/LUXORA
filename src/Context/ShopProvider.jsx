import { useCallback, useMemo, useState } from 'react';
import { DEMO_CART, DEMO_WISHLIST, PRODUCTS } from '../data/products';
import { useCart } from '../hooks/useCart';
import { useCatalog } from '../hooks/useCatalog';
import { usePersistentState } from '../hooks/usePersistentState';
import { calculateTotals, validateCoupon } from '../utils/cart';
import { ShopContext } from './ShopContext';

export default function ShopProvider({ children }) {
  const catalog = useCatalog(PRODUCTS);
  const cart = useCart(PRODUCTS, { initialCart: DEMO_CART, initialWishlist: DEMO_WISHLIST });
  const { cartItems, removeFromCart } = cart;

  // Which navbar dropdown is open: 'cart' | 'wishlist' | null.
  // Lives here so pages can open the mini cart after "Add to Cart".
  const [activePanel, setActivePanel] = useState(null);

  // Applied coupon code (saved so it carries over to the checkout).
  const [couponCode, setCouponCode] = usePersistentState('luxora:coupon', null);
  const cartTotals = useMemo(() => calculateTotals(cartItems, couponCode), [cartItems, couponCode]);

  /** Returns { ok, coupon } or { ok: false, error } so the form can show a message. */
  const applyCoupon = useCallback(
    (code) => {
      const result = validateCoupon(code, cartTotals.subtotal);
      if (result.ok) setCouponCode(result.coupon.code);
      return result;
    },
    [cartTotals.subtotal, setCouponCode],
  );

  const removeCoupon = useCallback(() => setCouponCode(null), [setCouponCode]);

  // Placed orders (newest first), saved in this browser.
  // 👉 With a backend, send the order to your API here instead.
  const [orders, setOrders] = usePersistentState('luxora:orders', []);

  /** Saves the order, then empties the cart and clears the coupon. */
  const placeOrder = useCallback(
    (order) => {
      setOrders((prev) => [order, ...prev]);
      cartItems.forEach((item) => removeFromCart(item.key));
      setCouponCode(null);
    },
    [cartItems, removeFromCart, setOrders, setCouponCode],
  );

  const getOrder = useCallback((orderId) => orders.find((order) => order.id === orderId) ?? null, [orders]);

  const value = useMemo(
    () => ({
      ...catalog,
      ...cart,
      products: PRODUCTS,
      activePanel,
      setActivePanel,
      cartTotals,
      applyCoupon,
      removeCoupon,
      orders,
      placeOrder,
      getOrder,
    }),
    [catalog, cart, activePanel, cartTotals, applyCoupon, removeCoupon, orders, placeOrder, getOrder],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}