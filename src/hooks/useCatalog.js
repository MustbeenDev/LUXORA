import { useCallback, useMemo, useState } from 'react';
import {
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  PRICE_LIMITS,
  PRODUCTS_PER_PAGE,
} from '../data/filterOptions';
import {
  countActiveFilters,
  filterProducts,
  getFacetCounts,
  isInCategory,
  sortProducts,
  toggleInArray,
} from '../utils/catalog';

const getProductPrice = (product) => {
  const sellerPrices = (product.sellers || [])
    .map((seller) => Number(seller.price))
    .filter((price) => Number.isFinite(price) && price > 0);

  if (sellerPrices.length) {
    return Math.min(...sellerPrices);
  }

  return Number(product.price ?? product.salePrice ?? 0);
};

const normalizeMarketplaceProduct = (product) => {
  if (!Array.isArray(product.sellers)) return product;

  const sellers = product.sellers;
  const lowestPrice = getProductPrice(product);

  return {
    ...product,
    price: lowestPrice,
    salePrice: lowestPrice,
    inStock: sellers.some(
      (seller) => Number(seller.stockQuantity) > 0,
    ),
    sellers,
    sellerCount: sellers.length,
  };
};

/**
 * Search, filters, sorting, view mode and pagination.
 * Supports both normal catalog products and marketplace products.
 */
export function useCatalog(products = []) {
  const [searchQuery, setSearchQueryState] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortByState] = useState(DEFAULT_SORT);
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(1);
  // The category page (/category/:slug) limits everything to one category and its
  // sub-categories. Separate from the sidebar filters, so "Clear all" keeps it.
  const [categoryScope, setCategoryScopeState] = useState(null);

  const normalizedProducts = useMemo(
    () => products.map(normalizeMarketplaceProduct),
    [products],
  );

  const setSearchQuery = useCallback((query) => {
    setSearchQueryState(query);
    setPage(1);
  }, []);

  const toggleFilter = useCallback((group, value) => {
    setFilters((prev) => ({
      ...prev,
      [group]: toggleInArray(prev[group], value),
    }));
    setPage(1);
  }, []);

  const setPriceRange = useCallback(([min, max]) => {
    const safeMin = Math.max(
      PRICE_LIMITS.min,
      Math.min(min, max),
    );
    const safeMax = Math.min(
      PRICE_LIMITS.max,
      Math.max(min, max),
    );

    setFilters((prev) => ({
      ...prev,
      price: [safeMin, safeMax],
    }));
    setPage(1);
  }, []);

  const setRating = useCallback((value) => {
    setFilters((prev) => ({
      ...prev,
      rating: prev.rating === value ? 0 : value,
    }));
    setPage(1);
  }, []);

  /**
   * Opens a category page: limits the products to it and starts with fresh filters.
   * `null` (leaving the page) only lifts the limit, so a menu choice made on the way
   * out (e.g. Shop → On Sale) is kept.
   */
  const setCategoryScope = useCallback((slug) => {
    setCategoryScopeState(slug || null);
    if (!slug) return;
    setFilters(DEFAULT_FILTERS);
    setSearchQueryState('');
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }, []);

  const setSortBy = useCallback((value) => {
    setSortByState(value);
    setPage(1);
  }, []);

  const applyQuickAction = useCallback((action) => {
    if (!action) return;

    setSearchQueryState('');
    setPage(1);

    switch (action.type) {
      case 'category':
        setFilters({
          ...DEFAULT_FILTERS,
          categories: [action.value],
        });
        break;

      case 'availability':
        setFilters({
          ...DEFAULT_FILTERS,
          availability: [action.value],
        });
        break;

      case 'sort':
        setFilters(DEFAULT_FILTERS);
        setSortByState(action.value);
        break;

      case 'reset':
      default:
        setFilters(DEFAULT_FILTERS);
        setSortByState(DEFAULT_SORT);
    }
  }, []);

  const scopedProducts = useMemo(
    () =>
      categoryScope
        ? normalizedProducts.filter((product) => isInCategory(product, categoryScope))
        : normalizedProducts,
    [normalizedProducts, categoryScope],
  );

  const results = useMemo(
    () =>
      sortProducts(
        filterProducts(scopedProducts, filters, searchQuery),
        sortBy,
      ),
    [scopedProducts, filters, searchQuery, sortBy],
  );

  const facetCounts = useMemo(
    () => getFacetCounts(scopedProducts),
    [scopedProducts],
  );

  const totalResults = results.length;
  const totalPages = Math.max(
    1,
    Math.ceil(totalResults / PRODUCTS_PER_PAGE),
  );

  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;

  const pageItems = results.slice(
    startIndex,
    startIndex + PRODUCTS_PER_PAGE,
  );

  return useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      filters,
      toggleFilter,
      setPriceRange,
      setRating,
      categoryScope,
      setCategoryScope,
      clearFilters,
      activeFilterCount: countActiveFilters(filters),
      facetCounts,
      sortBy,
      setSortBy,
      view,
      setView,
      applyQuickAction,
      pageItems,
      totalResults,
      totalPages,
      currentPage,
      setPage,
      rangeStart: totalResults ? startIndex + 1 : 0,
      rangeEnd: startIndex + pageItems.length,
    }),
    [
      searchQuery,
      setSearchQuery,
      filters,
      toggleFilter,
      setPriceRange,
      setRating,
      categoryScope,
      setCategoryScope,
      clearFilters,
      facetCounts,
      sortBy,
      setSortBy,
      view,
      applyQuickAction,
      pageItems,
      totalResults,
      totalPages,
      currentPage,
      startIndex,
    ],
  );
}