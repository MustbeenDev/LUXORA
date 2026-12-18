
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEMO_CART, DEMO_WISHLIST, PRODUCTS } from '../data/products';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useCatalog } from '../hooks/useCatalog';
import { usePersistentState } from '../hooks/usePersistentState';
import * as couponService from '../services/couponService';
import * as marketplaceService from '../services/marketplaceService';
import * as orderService from '../services/orderService';
import * as productService from '../services/productService';
import { getStartupData } from '../services/startup';
import { calculateTotals, normalizeCode, validateCoupon } from '../utils/cart';
import { ShopContext } from './ShopContext';

const mergeCoupons = (list, more) => {
  const byCode = new Map(list.map((coupon) => [coupon.code, coupon]));
  more.forEach((coupon) => byCode.set(coupon.code, coupon));
  return [...byCode.values()];
};

const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt);
const NO_ORDERS = [];

const unwrapMarketplaceProducts = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.products)) return response.products;
  if (Array.isArray(response?.data?.products)) return response.data.products;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

/**
 * Adds customer-facing price and stock information from seller listings.
 * Keeps the original sellers array for seller selection on product pages.
 */
const normalizeMarketplaceProduct = (product) => {
  const sellers = Array.isArray(product.sellers) ? product.sellers : [];

  if (!sellers.length) {
    return {
      ...product,
      sellers,
      sellerCount: 0,
    };
  }

  const availableSellers = sellers.filter(
    (seller) => Number(seller.stockQuantity) > 0,
  );

  const lowestPrice = sellers.reduce((lowest, seller) => {
    const price = Number(seller.price);

    if (!Number.isFinite(price) || price < 0) return lowest;
    return lowest === null ? price : Math.min(lowest, price);
  }, null);

  const totalStock = sellers.reduce(
    (total, seller) => total + Math.max(0, Number(seller.stockQuantity) || 0),
    0,
  );

  return {
    ...product,
    price: lowestPrice ?? Number(product.price) ?? 0,
    stockQuantity: totalStock,
    inStock: availableSellers.length > 0,
    sellerCount: sellers.length,
    sellers,
  };
};

export default function ShopProvider({ children }) {
  const { isAdmin } = useAuth();

  // Full product catalogue used by admin product management.
  const [products, setProducts] = useState(
    () => getStartupData().products ?? PRODUCTS,
  );

  const [nextProductId, setNextProductId] = useState(
    () =>
      getStartupData().nextProductId ??
      Math.max(0, ...PRODUCTS.map((product) => product.id)) + 1,
  );

  // Customer-facing marketplace catalogue.
  const [marketplaceProducts, setMarketplaceProducts] = useState([]);
  const [marketplaceLoaded, setMarketplaceLoaded] = useState(false);
  const [marketplaceLoading, setMarketplaceLoading] = useState(false);
  const [marketplaceError, setMarketplaceError] = useState('');

  // Use marketplace products for the customer shop once the API responds.
  // Keep the local/server catalogue as a fallback if the marketplace API fails.
  const shopProducts = useMemo(
    () =>
      marketplaceLoaded
        ? marketplaceProducts
        : products,
    [marketplaceLoaded, marketplaceProducts, products],
  );

  const catalog = useCatalog(shopProducts);

  const cart = useCart(shopProducts, {
    initialCart: DEMO_CART,
    initialWishlist: DEMO_WISHLIST,
  });

  const { cartItems, removeFromCart } = cart;

  const [activePanel, setActivePanel] = useState(null);

  const [coupons, setCoupons] = useState(
    () => getStartupData().coupons ?? [],
  );

  const [couponCode, setCouponCode] = usePersistentState(
    'luxora:coupon',
    null,
  );

  const cartTotals = useMemo(
    () => calculateTotals(cartItems, couponCode, coupons),
    [cartItems, couponCode, coupons],
  );

  /**
   * Loads the customer-facing marketplace catalogue.
   */
  const refreshMarketplaceProducts = useCallback(async (params = {}) => {
    setMarketplaceLoading(true);
    setMarketplaceError('');

    try {
      const response =
        await marketplaceService.fetchMarketplaceProducts(params);

      const result = unwrapMarketplaceProducts(response).map(
        normalizeMarketplaceProduct,
      );

      setMarketplaceProducts(result);
      setMarketplaceLoaded(true);

      return result;
    } catch (error) {
      setMarketplaceError(
        error?.message || 'Unable to load marketplace products.',
      );

      throw error;
    } finally {
      setMarketplaceLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMarketplaceProducts().catch(() => {
      // The local catalogue remains available as a fallback.
    });
  }, [refreshMarketplaceProducts]);

  const applyCoupon = useCallback(
    async (code) => {
      const normalized = normalizeCode(code);

      if (!normalized) {
        return {
          ok: false,
          error: 'Please enter a coupon code.',
        };
      }

      let coupon;

      try {
        coupon = await couponService.fetchCoupon(normalized);
      } catch (error) {
        return {
          ok: false,
          error: error.message,
        };
      }

      const known = coupon
        ? mergeCoupons(coupons, [coupon])
        : coupons.filter((item) => item.code !== normalized);

      setCoupons(known);

      const result = validateCoupon(
        normalized,
        cartTotals.subtotal,
        known,
      );

      if (result.ok) {
        setCouponCode(result.coupon.code);
      }

      return result;
    },
    [cartTotals.subtotal, coupons, setCouponCode],
  );

  const removeCoupon = useCallback(
    () => setCouponCode(null),
    [setCouponCode],
  );

  /**
   * Refreshes catalogue and coupon data after a checkout conflict.
   */
  const refreshShopData = useCallback(async () => {
    const code = couponCode ? normalizeCode(couponCode) : '';

    const [catalogData, cartCoupons] = await Promise.all([
      productService.fetchProducts(),
      couponService.fetchCartCoupons(code),
      refreshMarketplaceProducts().catch(() => null),
    ]);

    setProducts(catalogData.products);

    setNextProductId((prev) =>
      Math.max(prev, catalogData.nextId),
    );

    setCoupons((prev) =>
      mergeCoupons(
        prev.filter((coupon) => coupon.code !== code),
        cartCoupons,
      ),
    );

    if (
      code &&
      !cartCoupons.some((coupon) => coupon.code === code)
    ) {
      setCouponCode(null);
    }
  }, [couponCode, setCouponCode, refreshMarketplaceProducts]);

  const placeOrder = useCallback(
    async (request) => {
      const result = await orderService.placeOrder(request);

      cartItems.forEach((item) => removeFromCart(item.key));
      setCouponCode(null);

      // Refresh seller stock after a successful order.
      refreshMarketplaceProducts().catch(() => {});

      return result;
    },
    [
      cartItems,
      removeFromCart,
      setCouponCode,
      refreshMarketplaceProducts,
    ],
  );

  /* -------------------------- Admin panel data -------------------------- */

  const [allOrders, setAllOrders] = useState([]);
  const orders = isAdmin ? allOrders : NO_ORDERS;

  const loadAdminData = useCallback(async () => {
    const [orderList, couponList] = await Promise.all([
      orderService.fetchAllOrders(),
      couponService.fetchAllCoupons(),
    ]);

    setAllOrders(orderList);
    setCoupons(couponList);
  }, []);

  const getOrder = useCallback(
    (orderId) =>
      orders.find((order) => order.id === orderId) ?? null,
    [orders],
  );

  const updateOrder = useCallback(
    async (orderId, changes) => {
      const result = await orderService.updateOrder(orderId, changes);

      setAllOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? result.order : order,
        ),
      );

      refreshMarketplaceProducts().catch(() => {});

      return result;
    },
    [refreshMarketplaceProducts],
  );

  const addSampleOrders = useCallback(async () => {
    const samples = await orderService.addSampleOrders();

    setAllOrders((prev) =>
      [...prev.filter((order) => !order.demo), ...samples].sort(
        newestFirst,
      ),
    );
  }, []);

  const removeSampleOrders = useCallback(async () => {
    await orderService.removeSampleOrders();

    setAllOrders((prev) =>
      prev.filter((order) => !order.demo),
    );
  }, []);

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
      if (error.status !== 404) throw error;
    }

    setCoupons((prev) =>
      prev.filter((coupon) => coupon.code !== code),
    );
  }, []);

  const addProduct = useCallback(async (details) => {
    const product = await productService.createProduct(details);

    setProducts((prev) => [...prev, product]);

    setNextProductId((prev) =>
      Math.max(prev, product.id + 1),
    );

    return product;
  }, []);

  const updateProduct = useCallback(async (productId, changes) => {
    const product = await productService.updateProduct(
      productId,
      changes,
    );

    setProducts((prev) =>
      prev.map((item) =>
        item.id === productId ? product : item,
      ),
    );

    return product;
  }, []);

  const deleteProduct = useCallback(async (productId) => {
    try {
      await productService.deleteProduct(productId);
    } catch (error) {
      if (error.status !== 404) throw error;
    }

    setProducts((prev) =>
      prev.filter((item) => item.id !== productId),
    );

    setMarketplaceProducts((prev) =>
      prev.filter((item) => item.id !== productId),
    );
  }, []);

  const value = useMemo(
    () => ({
      ...catalog,
      ...cart,

      // Full catalogue for admin pages.
      products,
      nextProductId,

      // Customer-facing catalogue.
      shopProducts,
      marketplaceProducts,
      marketplaceLoading,
      marketplaceError,
      refreshMarketplaceProducts,

      // Admin product management.
      addProduct,
      updateProduct,
      deleteProduct,

      // Shop data.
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

      // Admin orders.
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
      shopProducts,
      marketplaceProducts,
      marketplaceLoading,
      marketplaceError,
      refreshMarketplaceProducts,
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

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
}
