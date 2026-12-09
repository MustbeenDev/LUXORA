import { PRICE_LIMITS } from '../data/filterOptions';

export const isOnSale = (product) => Boolean(product.oldPrice && product.oldPrice > product.price);

/** Adds the value if missing, removes it if present. */
export const toggleInArray = (array, value) =>
  array.includes(value) ? array.filter((item) => item !== value) : [...array, value];

const matchesSearch = (product, query) => {
  if (!query) return true;
  const haystack = [product.name, product.subtitle, product.category, ...product.materials]
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
};

const matchesAvailability = (product, availability) =>
  availability.every((rule) => {
    if (rule === 'in-stock') return product.inStock;
    if (rule === 'on-sale') return isOnSale(product);
    return true;
  });

/**
 * Applies search + every sidebar filter.
 * Values inside a group are OR-ed (Wood OR Metal); groups are AND-ed.
 * Availability rules are AND-ed (In Stock AND On Sale).
 */
export function filterProducts(products, filters, searchQuery = '') {
  const [minPrice, maxPrice] = filters.price;

  return products.filter(
    (product) =>
      matchesSearch(product, searchQuery.trim()) &&
      (!filters.categories.length || filters.categories.includes(product.category)) &&
      (!filters.materials.length ||
        product.materials.some((material) => filters.materials.includes(material))) &&
      (!filters.colors.length || filters.colors.includes(product.color)) &&
      product.price >= minPrice &&
      // The top of the slider means "and above", so expensive new products are never hidden.
      (maxPrice >= PRICE_LIMITS.max || product.price <= maxPrice) &&
      matchesAvailability(product, filters.availability),
  );
}

const SORTERS = {
  'best-selling': (a, b) => a.salesRank - b.salesRank,
  newest: (a, b) => new Date(b.dateAdded) - new Date(a.dateAdded),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  'name-asc': (a, b) => a.name.localeCompare(b.name),
};

export function sortProducts(products, sortBy) {
  const compare = SORTERS[sortBy] ?? SORTERS['best-selling'];
  return [...products].sort(compare);
}

/** Product counts per filter value, shown next to each checkbox. */
export function getFacetCounts(products) {
  const counts = { categories: {}, materials: {}, colors: {}, availability: {} };
  const bump = (group, key) => {
    counts[group][key] = (counts[group][key] ?? 0) + 1;
  };

  products.forEach((product) => {
    bump('categories', product.category);
    product.materials.forEach((material) => bump('materials', material));
    bump('colors', product.color);
    if (product.inStock) bump('availability', 'in-stock');
    if (isOnSale(product)) bump('availability', 'on-sale');
  });

  return counts;
}

export function countActiveFilters(filters) {
  const priceActive =
    filters.price[0] !== PRICE_LIMITS.min || filters.price[1] !== PRICE_LIMITS.max ? 1 : 0;
  return (
    filters.categories.length +
    filters.materials.length +
    filters.colors.length +
    filters.availability.length +
    priceActive
  );
}

/**
 * Page list with ellipses, e.g. [1, 2, 3, '…', 16] or [1, '…', 7, 8, 9, '…', 16].
 */
export function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 3) return [1, 2, 3, 'ellipsis-end', totalPages];
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis-start', totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis-start', currentPage - 1, currentPage, currentPage + 1, 'ellipsis-end', totalPages];
}