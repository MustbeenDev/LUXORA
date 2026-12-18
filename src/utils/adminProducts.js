/** Helpers for the admin product list and product form. */
import { COLOR_OPTIONS } from '../data/filterOptions';
import { getDescendantSlugs } from '../data/categoryTree';
import { isOnSale } from './catalog';
import { getProductSpecs, slugify } from './product';
import { localPartsToIso, toLocalDateTimeParts } from './offers';

export const getSku = (product) => `LX-${String(product.id).padStart(4, '0')}`;

/* ---------------------------------- List ---------------------------------- */

export const STOCK_FILTERS = [
  { value: 'all', label: 'All products' },
  { value: 'in-stock', label: 'In stock' },
  { value: 'out-of-stock', label: 'Out of stock' },
  { value: 'on-sale', label: 'On sale' },
];

export const PRODUCT_SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'price-low', label: 'Price: low to high' },
  { value: 'price-high', label: 'Price: high to low' },
  { value: 'best-selling', label: 'Best selling' },
];

const SORTERS = {
  newest: (a, b) => b.dateAdded.localeCompare(a.dateAdded) || b.id - a.id,
  name: (a, b) => a.name.localeCompare(b.name),
  'price-low': (a, b) => a.price - b.price,
  'price-high': (a, b) => b.price - a.price,
  'best-selling': (a, b) => a.salesRank - b.salesRank,
};

export function filterAdminProducts(products, { query = '', category = 'all', stock = 'all', sort = 'newest' }) {
  const text = query.trim().toLowerCase();
  return products
    .filter(
      (product) =>
        (!text ||
          product.name.toLowerCase().includes(text) ||
          product.subtitle.toLowerCase().includes(text) ||
          getSku(product).toLowerCase().includes(text)) &&
        (category === 'all' || getDescendantSlugs(category).has(product.category)) &&
        (stock === 'all' ||
          (stock === 'in-stock' && product.inStock) ||
          (stock === 'out-of-stock' && !product.inStock) ||
          (stock === 'on-sale' && isOnSale(product))),
    )
    .sort(SORTERS[sort] ?? SORTERS.newest);
}

/* ---------------------------------- Form ---------------------------------- */

const toText = (value) => (value === null || value === undefined ? '' : String(value));

/** Form values for a product (or an empty form for a new one). */
export function productToForm(product, nextId) {
  if (!product) {
    return {
      name: '',
      subtitle: '',
      description: '',
      price: '',
      oldPrice: '',
      image: `/images/product-${nextId}.jpg`,
      category: '', // chosen with the 3-level category picker
      color: COLOR_OPTIONS[0].value,
      materials: [],
      finishes: [],
      badge: 'new',
      inStock: true,
      stockQuantity: '25',
      offerEnabled: false,
      offerTitle: '',
      offerDescription: '',
      offerDiscountType: 'percentage',
      offerDiscountValue: '',
      offerStartDate: '',
      offerStartTime: '',
      offerEndDate: '',
      offerEndTime: '',
    };
  }
  const specs = getProductSpecs(product);
  const offer = product.offer ?? {};
  const start = toLocalDateTimeParts(offer.startAt);
  const end = toLocalDateTimeParts(offer.endAt);
  return {
    name: product.name,
    subtitle: product.subtitle,
    description: product.description,
    price: toText(product.price),
    oldPrice: toText(product.oldPrice),
    image: product.image,
    category: product.category,
    color: product.color,
    materials: [...product.materials],
    finishes: [...specs.finishes],
    badge: product.badge ?? '',
    inStock: product.inStock,
    stockQuantity: toText(product.stockQuantity ?? (product.inStock ? 25 : 0)),
    width: toText(specs.size?.[0]),
    depth: toText(specs.size?.[1]),
    height: toText(specs.size?.[2]),
    weight: toText(specs.weight),
    offerEnabled: offer.enabled === true,
    offerTitle: toText(offer.title),
    offerDescription: toText(offer.description),
    offerDiscountType: offer.discountType === 'fixed' ? 'fixed' : 'percentage',
    offerDiscountValue: toText(offer.discountValue),
    offerStartDate: start.date,
    offerStartTime: start.time,
    offerEndDate: end.date,
    offerEndTime: end.time,
  };
}

const isPositive = (value) => value !== '' && Number.isFinite(Number(value)) && Number(value) > 0;

/** Returns { field: message } for every problem in the form. */
export function validateProductForm(form, products, editingId = null) {
  const errors = {};
  const name = form.name.trim();

  if (name.length < 2) errors.name = 'Please enter a product name.';
  else if (products.some((product) => product.id !== editingId && slugify(product.name) === slugify(name))) {
    errors.name = 'Another product already uses this name.';
  }
  if (form.description.trim().length < 10) errors.description = 'Please write a short description (at least 10 characters).';

  if (!isPositive(form.price)) errors.price = 'Enter a price greater than 0.';
  else if (Number(form.price) > 100000) errors.price = 'That price looks too high.';
  if (form.oldPrice !== '' && (!isPositive(form.oldPrice) || Number(form.oldPrice) <= Number(form.price))) {
    errors.oldPrice = 'The compare-at price must be higher than the price.';
  }

  if (!/^(\/|https?:\/\/)\S+\.(jpe?g|png|webp|avif)$/i.test(form.image.trim())) {
    errors.image = 'Enter an image path like /images/product-25.jpg.';
  }
  if (!form.category) errors.category = 'Choose a category, down to the last level (e.g. Furniture › Sofas).';
  if (!form.materials.length) errors.materials = 'Choose at least one material.';
  if (!form.finishes.length) errors.finishes = 'Choose at least one finish.';

  const sizeFields = ['width', 'depth', 'height'];
  const filledSizes = sizeFields.filter((field) => form[field] !== '');
  if (filledSizes.length && sizeFields.some((field) => !isPositive(form[field]))) {
    errors.size = 'Enter width, depth and height (in cm), or leave all three empty.';
  }
  if (form.weight !== '' && !isPositive(form.weight)) errors.weight = 'Enter the weight in kg.';

  if (form.stockQuantity === '' || !Number.isInteger(Number(form.stockQuantity)) || Number(form.stockQuantity) < 0 || Number(form.stockQuantity) > 100000) {
    errors.stockQuantity = 'Enter a whole-number stock quantity from 0 to 100,000.';
  }

  if (form.offerEnabled) {
    const discount = Number(form.offerDiscountValue);
    if (!Number.isFinite(discount) || discount <= 0) errors.offerDiscountValue = 'Offer discount must be greater than zero.';
    else if (form.offerDiscountType === 'percentage' && discount > 100) errors.offerDiscountValue = 'Percentage discount cannot exceed 100%.';
    else if (form.offerDiscountType === 'fixed' && discount > Number(form.price)) errors.offerDiscountValue = 'Fixed discount cannot exceed the product price.';
    if (!form.offerStartDate || !form.offerStartTime) errors.offerStartAt = 'Enter a valid offer start date and time.';
    if (!form.offerEndDate || !form.offerEndTime) errors.offerEndAt = 'Enter a valid offer end date and time.';
    const start = localPartsToIso(form.offerStartDate, form.offerStartTime);
    const end = localPartsToIso(form.offerEndDate, form.offerEndTime);
    if (start && end && new Date(end).getTime() <= new Date(start).getTime()) errors.offerEndAt = 'Offer end date and time must be later than the start.';
  }

  return errors;
}

/** Turns form values into the product fields that get saved. */
export function formToProduct(form) {
  const hasSize = form.width !== '' && form.depth !== '' && form.height !== '';
  return {
    name: form.name.trim(),
    subtitle: form.subtitle.trim(),
    description: form.description.trim(),
    price: Math.round(Number(form.price) * 100) / 100,
    oldPrice: form.oldPrice === '' ? null : Math.round(Number(form.oldPrice) * 100) / 100,
    image: form.image.trim(),
    category: form.category,
    color: form.color,
    materials: form.materials,
    finishes: form.finishes,
    badge: form.badge || null,
    inStock: form.inStock && Number(form.stockQuantity) > 0,
    stockQuantity: Number(form.stockQuantity),
    size: hasSize ? [Number(form.width), Number(form.depth), Number(form.height)] : null,
    weight: form.weight === '' ? null : Number(form.weight),
    offer: {
      enabled: Boolean(form.offerEnabled),
      title: form.offerTitle?.trim() ?? '',
      description: form.offerDescription?.trim() ?? '',
      discountType: form.offerDiscountType,
      discountValue: form.offerDiscountValue === '' ? 0 : Number(form.offerDiscountValue),
      startAt: localPartsToIso(form.offerStartDate, form.offerStartTime),
      endAt: localPartsToIso(form.offerEndDate, form.offerEndTime),
    },
  };
}