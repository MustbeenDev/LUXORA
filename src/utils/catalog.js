import { PRICE_LIMITS } from '../data/filterOptions';
import { getCategoryPath, getDescendantSlugs } from '../data/categoryTree';

/** True when the product is in `slug` or one of its sub-categories. */
export const isInCategory = (product, slug) => getDescendantSlugs(slug).has(product.category);

export const getLowestSellerPrice = (product) => {
  const prices = (product.sellers || [])
    .map((seller) => Number(seller.price))
    .filter((price) => Number.isFinite(price) && price > 0);

  return prices.length
    ? Math.min(...prices)
    : Number(product.price ?? 0);
};

export const hasActiveSeller = (product) =>
  (product.sellers || []).some(
    (seller) => Number(seller.stockQuantity) > 0,
  );

export const isOnSale = (product) => {
  const price = getLowestSellerPrice(product);

  const oldPrice = Number(
    product.oldPrice ?? product.compareAtPrice ?? 0,
  );

  const hasOriginalPrice = oldPrice > price;

  const hasSellerOffer = (product.sellers || []).some((seller) => {
    const offer = seller.offer;

    if (!offer?.enabled) return false;

    const discount = Number(offer.discountValue || 0);
    const sellerPrice = Number(seller.price || 0);

    if (discount <= 0 || sellerPrice <= 0) return false;

    const now = Date.now();

    if (offer.startAt && new Date(offer.startAt).getTime() > now) {
      return false;
    }

    if (offer.endAt && new Date(offer.endAt).getTime() < now) {
      return false;
    }

    return true;
  });

  return hasOriginalPrice || hasSellerOffer;
};

/** Adds the value if missing, removes it if present. */
export const toggleInArray = (array, value) =>
  array.includes(value)
    ? array.filter((item) => item !== value)
    : [...array, value];

const matchesSearch = (product, query) => {
  if (!query) return true;

  const haystack = [
    product.name,
    product.subtitle,
    product.description,
    product.category,
    ...(product.materials || []),
    ...(product.sellers || []).map((seller) => seller.sellerName),
  ]
    .filter(Boolean)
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
    if (rule === 'in-stock') {
      return product.sellers
        ? hasActiveSeller(product)
        : Boolean(product.inStock);
    }

    if (rule === 'on-sale') {
      return isOnSale(product);
    }

    return true;
  });

/**
 * Applies search and sidebar filters.
 * Values inside a group are OR-ed.
 * Different groups are AND-ed.
 * A category also matches the products of its sub-categories.
 */
export function filterProducts(products, filters, searchQuery = '') {
  const [minPrice, maxPrice] = filters.price;
  const minRating = Number(filters.rating) || 0;

  return products.filter((product) => {
    const price = getLowestSellerPrice(product);

    return (
      matchesSearch(product, searchQuery.trim()) &&
      (!filters.categories.length ||
        filters.categories.some((slug) => isInCategory(product, slug))) &&
      (!minRating || Number(product.rating || 0) >= minRating) &&
      (!filters.materials.length ||
        (product.materials || []).some((material) =>
          filters.materials.includes(material),
        )) &&
      (!filters.colors.length ||
        filters.colors.includes(product.color)) &&
      price >= minPrice &&
      (maxPrice >= PRICE_LIMITS.max || price <= maxPrice) &&
      matchesAvailability(product, filters.availability)
    );
  });
}

const getDateValue = (product) => {
  const value = product.dateAdded ?? product.createdAt;
  const date = value ? new Date(value).getTime() : 0;

  return Number.isFinite(date) ? date : 0;
};

const SORTERS = {
  'best-selling': (a, b) =>
    Number(a.salesRank ?? 0) - Number(b.salesRank ?? 0),

  newest: (a, b) => getDateValue(b) - getDateValue(a),

  'price-asc': (a, b) =>
    getLowestSellerPrice(a) - getLowestSellerPrice(b),

  'price-desc': (a, b) =>
    getLowestSellerPrice(b) - getLowestSellerPrice(a),

  'name-asc': (a, b) =>
    String(a.name || '').localeCompare(String(b.name || '')),
};

export function sortProducts(products, sortBy) {
  const compare = SORTERS[sortBy] ?? SORTERS['best-selling'];

  return [...products].sort(compare);
}

/** Product counts per filter value. */
export function getFacetCounts(products) {
  const counts = {
    categories: {},
    materials: {},
    colors: {},
    availability: {},
    rating: {},
  };

  const bump = (group, key) => {
    if (!key) return;

    counts[group][key] = (counts[group][key] ?? 0) + 1;
  };

  products.forEach((product) => {
    // A product counts for its category and every parent category above it.
    const path = getCategoryPath(product.category);
    if (path.length) path.forEach((category) => bump('categories', category.slug));
    else bump('categories', product.category);

    [4, 3, 2].forEach((stars) => {
      if (Number(product.rating || 0) >= stars) bump('rating', stars);
    });

    (product.materials || []).forEach((material) => {
      bump('materials', material);
    });

    bump('colors', product.color);

    const inStock = product.sellers
      ? hasActiveSeller(product)
      : Boolean(product.inStock);

    if (inStock) {
      bump('availability', 'in-stock');
    }

    if (isOnSale(product)) {
      bump('availability', 'on-sale');
    }
  });

  return counts;
}

export function countActiveFilters(filters) {
  const priceActive =
    filters.price[0] !== PRICE_LIMITS.min ||
    filters.price[1] !== PRICE_LIMITS.max
      ? 1
      : 0;

  return (
    filters.categories.length +
    (Number(filters.rating) > 0 ? 1 : 0) +
    filters.materials.length +
    filters.colors.length +
    filters.availability.length +
    priceActive
  );
}

/** Page list with ellipses. */
export function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis-end', totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      'ellipsis-start',
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    'ellipsis-start',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis-end',
    totalPages,
  ];
}