/**
 * Filter, sort and pagination settings for the shop page.
 * `value` must match the matching field in src/data/products.js.
 */
import { getCategoryRows, setCategoryTree } from './categoryTree';

/**
 * Product categories. These five are the defaults used before the server answers;
 * the live list (Admin → Categories) replaces them at start-up — see applyServerCategories().
 */
export const CATEGORY_OPTIONS = [
  { value: 'living-room', label: 'Living Room' },
  { value: 'bedroom', label: 'Bedroom' },
  { value: 'dining-room', label: 'Dining Room' },
  { value: 'office', label: 'Office' },
  { value: 'outdoor', label: 'Outdoor' },
];

// Until the server answers, the defaults above are the (top-level) category tree.
setCategoryTree(CATEGORY_OPTIONS.map((option) => ({ slug: option.value, name: option.label })));

/**
 * Replaces CATEGORY_OPTIONS (in place, so every importer sees it) with the active,
 * approved categories from GET /api/categories, in menu order. Sub-categories carry
 * `depth` (1 = sub-category, 2 = sub-sub-category). Also updates the category tree
 * used by menus and category pages (src/data/categoryTree.js).
 */
export function applyServerCategories(categories) {
  if (!Array.isArray(categories) || !categories.length) return;
  setCategoryTree(categories);
  const next = getCategoryRows().map((category) => ({
    value: category.slug,
    label: category.name,
    depth: category.depth,
  }));
  if (next.length) CATEGORY_OPTIONS.splice(0, CATEGORY_OPTIONS.length, ...next);
}

/** Minimum review stars (0 = any). */
export const RATING_OPTIONS = [
  { value: 4, label: '4 stars & up' },
  { value: 3, label: '3 stars & up' },
  { value: 2, label: '2 stars & up' },
];

export const MATERIAL_OPTIONS = [
  { value: 'wood', label: 'Wood' },
  { value: 'fabric', label: 'Fabric' },
  { value: 'metal', label: 'Metal' },
  { value: 'marble', label: 'Marble' },
  { value: 'plastic', label: 'Plastic' },
];

/** Swatch colours describe product finishes (data), not the site theme. */
export const COLOR_OPTIONS = [
  { value: 'beige', label: 'Beige', hex: '#D8C3A5' },
  { value: 'grey', label: 'Grey', hex: '#A19E98' },
  { value: 'black', label: 'Black', hex: '#24231F' },
  { value: 'olive', label: 'Olive', hex: '#65734E' },
  { value: 'brown', label: 'Brown', hex: '#8B5A2B' },
  { value: 'cream', label: 'Cream', hex: '#EAE3D7' },
];

export const AVAILABILITY_OPTIONS = [
  { value: 'in-stock', label: 'In Stock' },
  { value: 'on-sale', label: 'On Sale' },
];

export const PRICE_LIMITS = { min: 0, max: 2000, step: 10, minGap: 50 };

export const SORT_OPTIONS = [
  { value: 'best-selling', label: 'Best Selling' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A – Z' },
];

export const DEFAULT_SORT = 'best-selling';

export const PRODUCTS_PER_PAGE = 8;

export const DEFAULT_FILTERS = {
  categories: [],
  materials: [],
  colors: [],
  availability: [],
  price: [PRICE_LIMITS.min, PRICE_LIMITS.max],
  rating: 0, // minimum average review stars; 0 = any
};