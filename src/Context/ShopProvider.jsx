import { useCallback, useMemo, useState } from 'react';
import { DEMO_CART, DEMO_WISHLIST, PRODUCTS } from '../data/products';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useCatalog } from '../hooks/useCatalog';
import { usePersistentState } from '../hooks/usePersistentState';
import * as couponService from '../services/couponService';
import * as orderService from '../services/orderService';
import * as productService from '../services/productService';
import { getStartupData } from '../services/startup';
import { calculateTotals, normalizeCode, validateCoupon } from '../utils/cart';
import { ShopContext } from './ShopContext';

/** Adds or replaces coupons in a list (matched by code), keeping the list's order. */
const mergeCoupons = (list, more) => {
  const byCode = new Map(list.map((coupon) => [coupon.code, coupon]));
  more.forEach((coupon) => byCode.set(coupon.code, coupon));
  return [...byCode.values()];
};

const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt);
const NO_ORDERS = [];

export default function ShopProvider({ children }) {
  const { isAdmin } = useAuth();

  // Product catalogue from the server (loaded before the site opens). If the server couldn't be reached
  // on a first visit, the products in src/data/products.js are shown instead.
  const [products, setProducts] = useState(() => getStartupData().products ?? PRODUCTS);
  // Only used for the suggested image name of a new product; the server gives the real id.
  const [nextProductId, setNextProductId] = useState(
    () => getStartupData().nextProductId ?? Math.max(0, ...PRODUCTS.map((product) => product.id)) + 1,
  );

  const catalog = useCatalog(products);
  const cart = useCart(products, { initialCart: DEMO_CART, initialWishlist: DEMO_WISHLIST });
  const { cartItems, removeFromCart } = cart;

  // Which navbar dropdown is open: 'cart' | 'wishlist' | null.
  // Lives here so pages can open the mini cart after "Add to Cart".
  const [activePanel, setActivePanel] = useState(null);

  // Coupons this browser knows about: the codes suggested in the cart and codes the customer typed
  // (every coupon once an admin opens the admin panel). The server checks the code again for each order.
  const [coupons, setCoupons] = useState(() => getStartupData().coupons ?? []);

  // Applied coupon code (saved so it carries over to the checkout).
  const [couponCode, setCouponCode] = usePersistentState('luxora:coupon', null);
  const cartTotals = useMemo(() => calculateTotals(cartItems, couponCode, coupons), [cartItems, couponCode, coupons]);

  /** Asks the server about the code, then returns { ok, coupon } or { ok: false, error } for the form. */
  const applyCoupon = useCallback(
    async (code) => {
      const normalized = normalizeCode(code);
      if (!normalized) return { ok: false, error: 'Please enter a coupon code.' };
      let coupon;
      try {
        coupon = await couponService.fetchCoupon(normalized);
      } catch (error) {
        return { ok: false, error: error.message };
      }
      const known = coupon ? mergeCoupons(coupons, [coupon]) : coupons.filter((item) => item.code !== normalized);
      setCoupons(known);
      const result = validateCoupon(normalized, cartTotals.subtotal, known);
      if (result.ok) setCouponCode(result.coupon.code);
      return result;
    },
    [cartTotals.subtotal, coupons, setCouponCode],
  );

  const removeCoupon = useCallback(() => setCouponCode(null), [setCouponCode]);

  /**
   * Loads the latest products and cart coupons again — used when the server refuses an order because
   * something changed (a price, a product sold out, a coupon switched off).
   */
  const refreshShopData = useCallback(async () => {
    const code = couponCode ? normalizeCode(couponCode) : '';
    const [catalogData, cartCoupons] = await Promise.all([productService.fetchProducts(), couponService.fetchCartCoupons(code)]);
    setProducts(catalogData.products);
    setNextProductId((prev) => Math.max(prev, catalogData.nextId));
    setCoupons((prev) => mergeCoupons(prev.filter((coupon) => coupon.code !== code), cartCoupons));
    if (code && !cartCoupons.some((coupon) => coupon.code === code)) setCouponCode(null); // deleted code
  }, [couponCode, setCouponCode]);

  /**
   * Sends the order to the server (which prices it again), then empties the cart and clears the coupon.
   * Returns { order, payment } (payment: the payment page to open for card / JazzCash / Easypaisa);
   * throws the server's error (400 form fields, 409 something changed).
   */
  const placeOrder = useCallback(
    async (request) => {
      const result = await orderService.placeOrder(request);
      cartItems.forEach((item) => removeFromCart(item.key));
      setCouponCode(null);
      return result;
    },
    [cartItems, removeFromCart, setCouponCode],
  );

  /* ------------------------------------------------------- Admin panel data */

  // Every order — loaded by AdminLayout when an admin opens the panel; hidden again after logging out.
  const [allOrders, setAllOrders] = useState([]);
  const orders = isAdmin ? allOrders : NO_ORDERS;

  /** Admin: loads every order and every coupon from the server. */
  const loadAdminData = useCallback(async () => {
    const [orderList, couponList] = await Promise.all([orderService.fetchAllOrders(), couponService.fetchAllCoupons()]);
    setAllOrders(orderList);
    setCoupons(couponList);
  }, []);

  const getOrder = useCallback((orderId) => orders.find((order) => order.id === orderId) ?? null, [orders]);

  /** Admin: changes: { status, note, notify } · { paymentStatus: 'paid' } · { paymentStatus: 'refunded' }. */
  const updateOrder = useCallback(async (orderId, changes) => {
    const result = await orderService.updateOrder(orderId, changes);
    setAllOrders((prev) => prev.map((order) => (order.id === orderId ? result.order : order)));
    return result; // { order, email } — email says whether the customer was emailed
  }, []);

  /** Admin: adds the sample orders (for previewing the dashboard). */
  const addSampleOrders = useCallback(async () => {
    const samples = await orderService.addSampleOrders();
    setAllOrders((prev) => [...prev.filter((order) => !order.demo), ...samples].sort(newestFirst));
  }, []);

  /** Admin: removes the sample orders again. */
  const removeSampleOrders = useCallback(async () => {
    await orderService.removeSampleOrders();
    setAllOrders((prev) => prev.filter((order) => !order.demo));
  }, []);

  /** Admin: coupons (a code never changes once created). Each returns the saved coupon. */
  const addCoupon = useCallback(async (details) => {
    const saved = await couponService.createCoupon(details);
    setCoupons((prev) => mergeCoupons(prev, [saved]));
    return saved;
  }, []);

  const updateCoupon = useCallback(async (code, changes) => {
    const saved = await couponService.updateCoupon(code, changes);
    setCoupons((prev) => mergeCoupons(prev, [saved]));
    return saved;
  }, []);

  const deleteCoupon = useCallback(async (code) => {
    try {
      await couponService.deleteCoupon(code);
    } catch (error) {
      if (error.status !== 404) throw error; // 404 = already deleted (e.g. in another tab)
    }
    setCoupons((prev) => prev.filter((coupon) => coupon.code !== code));
  }, []);

  /** Admin: saves a new product on the server and returns it (with its new id). */
  const addProduct = useCallback(async (details) => {
    const product = await productService.createProduct(details);
    setProducts((prev) => [...prev, product]);
    setNextProductId((prev) => Math.max(prev, product.id + 1));
    return product;
  }, []);

  /** Admin: send only what changes, e.g. updateProduct(7, { inStock: false }). */
  const updateProduct = useCallback(async (productId, changes) => {
    const product = await productService.updateProduct(productId, changes);
    setProducts((prev) => prev.map((item) => (item.id === productId ? product : item)));
    return product;
  }, []);

  const deleteProduct = useCallback(async (productId) => {
    try {
      await productService.deleteProduct(productId);
    } catch (error) {
      if (error.status !== 404) throw error; // 404 = already deleted (e.g. in another tab)
    }
    setProducts((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const value = useMemo(
    () => ({
      ...catalog,
      ...cart,
      products,
      nextProductId,
      addProduct,
      updateProduct,
      deleteProduct,
      refreshShopData,
      activePanel,
      setActivePanel,
      cartTotals,
      applyCoupon,
      removeCoupon,
      coupons,
      addCoupon,
      updateCoupon,
      deleteCoupon,
      placeOrder,
      orders,
      getOrder,
      loadAdminData,
      updateOrder,
      addSampleOrders,
      removeSampleOrders,
    }),
    [
      catalog,
      cart,
      products,
      nextProductId,
      addProduct,
      updateProduct,
      deleteProduct,
      refreshShopData,
      activePanel,
      cartTotals,
      applyCoupon,
      removeCoupon,
      coupons,
      addCoupon,
      updateCoupon,
      deleteCoupon,
      placeOrder,
      orders,
      getOrder,
      loadAdminData,
      updateOrder,
      addSampleOrders,
      removeSampleOrders,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}