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
  sortProducts,
  toggleInArray,
} from '../utils/catalog';

/**
 * Search, filters, sorting, view mode and pagination for the product listing.
 * Every change that alters the result set resets to page 1.
 */
export function useCatalog(products) {
  const [searchQuery, setSearchQueryState] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortByState] = useState(DEFAULT_SORT);
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(1);

  const setSearchQuery = useCallback((query) => {
    setSearchQueryState(query);
    setPage(1);
  }, []);

  const toggleFilter = useCallback((group, value) => {
    setFilters((prev) => ({ ...prev, [group]: toggleInArray(prev[group], value) }));
    setPage(1);
  }, []);

  const setPriceRange = useCallback(([min, max]) => {
    const safeMin = Math.max(PRICE_LIMITS.min, Math.min(min, max));
    const safeMax = Math.min(PRICE_LIMITS.max, Math.max(min, max));
    setFilters((prev) => ({ ...prev, price: [safeMin, safeMax] }));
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

  /** Shortcuts used by the navbar dropdowns (e.g. Shop → Bedroom). */
  const applyQuickAction = useCallback((action) => {
    if (!action) return;
    setSearchQueryState('');
    setPage(1);

    switch (action.type) {
      case 'category':
        setFilters({ ...DEFAULT_FILTERS, categories: [action.value] });
        break;
      case 'availability':
        setFilters({ ...DEFAULT_FILTERS, availability: [action.value] });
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

  const results = useMemo(
    () => sortProducts(filterProducts(products, filters, searchQuery), sortBy),
    [products, filters, searchQuery, sortBy],
  );

  const facetCounts = useMemo(() => getFacetCounts(products), [products]);

  const totalResults = results.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PRODUCTS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const pageItems = results.slice(startIndex, startIndex + PRODUCTS_PER_PAGE);

  return useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      filters,
      toggleFilter,
      setPriceRange,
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
