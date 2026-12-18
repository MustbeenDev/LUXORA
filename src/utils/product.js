import { CATEGORY_OPTIONS, COLOR_OPTIONS, MATERIAL_OPTIONS } from '../data/filterOptions';
import { getCategoryPath } from '../data/categoryTree';
import {
  CATEGORY_DETAILS,
  DEFAULT_CARE,
  GALLERY_SIZE,
  MATERIAL_CARE,
  PRODUCT_SPECS,
} from '../data/productDetails';

const CM_PER_INCH = 2.54;

const labelFor = (options, value) => options.find((option) => option.value === value)?.label ?? value;

/** "Bouclé Armchair" → "boucle-armchair" */
export const slugify = (text) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Uses product.slug if you add one in products.js, otherwise builds it from the name. */
export const getProductSlug = (product) => product.slug ?? slugify(product.name);

export const getProductPath = (product) => `/product/${getProductSlug(product)}`;

export const getProductBySlug = (products, slug) =>
  products.find((product) => getProductSlug(product) === slug) ?? null;

/**
 * Category name with its parents ("Furniture › Sofas"); a category that was switched off
 * still gets a readable label ("home-office" → "Home Office").
 */
export const getCategoryLabel = (value) => {
  const path = getCategoryPath(value);
  if (path.length) return path.map((category) => category.name).join(' › ');
  const label = labelFor(CATEGORY_OPTIONS, value);
  return label === value && typeof value === 'string'
    ? value.split('-').filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
    : label;
};

export const getMaterialLabels = (product) =>
  product.materials.map((material) => labelFor(MATERIAL_OPTIONS, material));

/** /images/product-1.jpg → [/images/product-1.jpg, /images/product-1-2.jpg, …] */
export const getGalleryImages = (product) => {
  const extension = product.image.slice(product.image.lastIndexOf('.'));
  const base = product.image.slice(0, -extension.length);
  return Array.from({ length: GALLERY_SIZE }, (_, index) =>
    index === 0 ? product.image : `${base}-${index + 1}${extension}`,
  );
};

/**
 * Size (cm), weight (kg) and finishes. Values saved on the product itself (admin panel)
 * win over PRODUCT_SPECS in src/data/productDetails.js.
 */
export function getProductSpecs(product) {
  const specs = PRODUCT_SPECS[product.id] ?? {};
  const own = (field) => Object.hasOwn(product, field);
  return {
    size: own('size') ? product.size : (specs.size ?? null),
    weight: own('weight') ? product.weight : (specs.weight ?? null),
    finishes: product.finishes?.length ? product.finishes : (specs.finishes ?? [product.color]),
  };
}

/** Finish options for a product as full COLOR_OPTIONS objects (first = default). */
export const getFinishOptions = (product) => {
  const values = getProductSpecs(product).finishes;
  return values
    .map((value) => COLOR_OPTIONS.find((option) => option.value === value))
    .filter(Boolean);
};

export const getDefaultFinish = (product) => getFinishOptions(product)[0]?.value ?? product.color;

export const getFinishLabel = (value) => labelFor(COLOR_OPTIONS, value);

/** Estimated delivery window, e.g. "Thu, Nov 26 – Wed, Dec 2". Heavier items take longer. */
export const getDeliveryWindow = (weightKg = 0, from = new Date()) => {
  const [minDays, maxDays] = weightKg > 40 ? [7, 12] : weightKg > 12 ? [5, 8] : [2, 4];
  const format = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const addDays = (days) => {
    const date = new Date(from);
    date.setDate(date.getDate() + days);
    return format.format(date);
  };
  return `${addDays(minDays)} – ${addDays(maxDays)}`;
};

/** Everything the product page needs beyond the basic product record. */
export function getProductDetails(product) {
  const specs = getProductSpecs(product);
  const category = CATEGORY_DETAILS[product.category] ?? {};
  const size = specs.size ?? null;

  const care = product.materials.length
    ? product.materials.map((material) => ({
        label: labelFor(MATERIAL_OPTIONS, material),
        text: MATERIAL_CARE[material] ?? DEFAULT_CARE,
      }))
    : [{ label: 'General care', text: DEFAULT_CARE }];

  return {
    sku: `LX-${String(product.id).padStart(4, '0')}`,
    gallery: getGalleryImages(product),
    finishes: getFinishOptions(product),
    size,
    sizeInches: size?.map((cm) => Math.round((cm / CM_PER_INCH) * 10) / 10) ?? null,
    weight: specs.weight ?? null,
    story: category.story ?? '',
    assembly: category.assembly ?? 'Delivered ready to use.',
    warrantyYears: category.warrantyYears ?? 1,
    care,
    deliveryWindow: getDeliveryWindow(specs.weight ?? 0),
  };
}

/** Same category first, then best sellers, never the current product. */
export function getRelatedProducts(product, products, limit = 4) {
  const others = products.filter((item) => item.id !== product.id);
  const sameCategory = others.filter((item) => item.category === product.category);
  const fillers = others
    .filter((item) => item.category !== product.category)
    .sort((a, b) => a.salesRank - b.salesRank);
  return [...sameCategory, ...fillers].slice(0, limit);
}