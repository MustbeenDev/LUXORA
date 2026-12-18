/**
 * Product rules. Colours and materials must match src/data/filterOptions.js on the website.
 * Categories are managed in Admin → Categories (CATEGORIES below are only the defaults
 * that are created on first start).
 */
import { assertValid, text } from './validate.js';

export const CATEGORIES = ['living-room', 'bedroom', 'dining-room', 'office', 'outdoor'];
export const COLORS = ['beige', 'grey', 'black', 'olive', 'brown', 'cream'];
export const MATERIALS = ['wood', 'fabric', 'metal', 'marble', 'plastic'];
const BADGES = [null, 'new', 'sale'];

const IMAGE_PATH = /^(\/|https?:\/\/)\S+\.(jpe?g|png|webp|avif)$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "Bouclé Armchair" → "boucle-armchair" (same as the website's slugify). */
export const slugify = (value) =>
  String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const isBlank = (value) => value === null || value === undefined || value === '';
const toMoney = (value) => Math.round(Number(value) * 100) / 100;
const isPositive = (value, max) => Number.isFinite(value) && value > 0 && value <= max;
const onlyFrom = (list, allowed) => Array.isArray(list) && list.every((item) => allowed.includes(item));

export const today = () => new Date().toISOString().slice(0, 10);

const roundMoney = (value) => Math.round(value * 100) / 100;

export function getOfferStatus(offer, now = new Date()) {
  if (!offer?.enabled) return 'disabled';
  const start = offer.startAt ? new Date(offer.startAt) : null;
  const end = offer.endAt ? new Date(offer.endAt) : null;
  if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 'disabled';
  if (now.getTime() < start.getTime()) return 'upcoming';
  if (now.getTime() >= end.getTime()) return 'expired';
  return 'active';
}

export function calculateOfferPrice(price, offer, now = new Date()) {
  if (getOfferStatus(offer, now) !== 'active') return roundMoney(price);
  const value = Number(offer.discountValue);
  if (!Number.isFinite(value) || value <= 0) return roundMoney(price);
  const discounted = offer.discountType === 'fixed'
    ? price - value
    : price * (1 - value / 100);
  return roundMoney(Math.max(0, discounted));
}

export function attachOfferDetails(product, now = new Date()) {
  const plain = typeof product.toJSON === 'function' ? product.toJSON() : { ...product };
  const offer = plain.offer ?? {};
  const status = getOfferStatus(offer, now);
  const originalPrice = roundMoney(Number(plain.price));
  return {
    ...plain,
    offer: {
      ...offer,
      status,
      originalPrice,
      discountedPrice: calculateOfferPrice(originalPrice, offer, now),
      discountPercent: offer.discountType === 'percentage' ? Number(offer.discountValue) :
        originalPrice > 0 ? Math.round((Number(offer.discountValue) / originalPrice) * 100) : 0,
    },
  };
}

/**
 * Checks a product sent by the admin panel and returns the cleaned fields
 * (without `id` and `slug`). Throws a 400 error with the same field names as the product form.
 */
export function checkProduct(raw = {}) {
  const product = {
    name: text(raw.name),
    subtitle: text(raw.subtitle),
    description: text(raw.description),
    price: toMoney(raw.price),
    oldPrice: isBlank(raw.oldPrice) ? null : toMoney(raw.oldPrice),
    image: text(raw.image),
    category: raw.category,
    color: raw.color,
    materials: Array.isArray(raw.materials) ? [...new Set(raw.materials)] : [],
    finishes: Array.isArray(raw.finishes) ? [...new Set(raw.finishes)] : [],
    badge: raw.badge || null,
    stockQuantity: Number.isInteger(Number(raw.stockQuantity)) && Number(raw.stockQuantity) >= 0
      ? Number(raw.stockQuantity)
      : (raw.inStock === false ? 0 : 25),
    inStock: (Number.isInteger(Number(raw.stockQuantity)) ? Number(raw.stockQuantity) > 0 : raw.inStock !== false) && raw.inStock !== false,
    size: Array.isArray(raw.size) && raw.size.length ? raw.size.map(Number) : [],
    weight: isBlank(raw.weight) ? null : Number(raw.weight),
    dateAdded: DATE.test(raw.dateAdded) ? raw.dateAdded : today(),
    salesRank: Number.isInteger(Number(raw.salesRank)) && Number(raw.salesRank) > 0 ? Number(raw.salesRank) : 999,
  };

  const errors = {};
  if (product.name.length < 2) errors.name = 'Please enter a product name.';
  else if (product.name.length > 80) errors.name = 'Please use 80 characters or fewer.';
  if (product.subtitle.length > 80) errors.subtitle = 'Please use 80 characters or fewer.';
  if (product.description.length < 10) errors.description = 'Please write a short description (at least 10 characters).';
  else if (product.description.length > 2000) errors.description = 'Please keep the description under 2,000 characters.';
  if (!isPositive(product.price, 100000)) errors.price = 'Enter a price greater than 0 (up to 100,000).';
  if (product.oldPrice !== null && !(Number.isFinite(product.oldPrice) && product.oldPrice > product.price)) {
    errors.oldPrice = 'The compare-at price must be higher than the price.';
  }
  if (!IMAGE_PATH.test(product.image)) errors.image = 'Enter an image path like /images/product-25.jpg.';
  // Categories live in the database (Admin → Categories); the controller checks the slug is
  // active and approved. Here we only check its shape.
  if (typeof product.category !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.category) || product.category.length > 70) {
    errors.category = 'Please choose a category.';
  }
  if (!COLORS.includes(product.color)) errors.color = 'Please choose a colour.';
  if (!product.materials.length || !onlyFrom(product.materials, MATERIALS)) errors.materials = 'Choose at least one material.';
  if (!product.finishes.length || !onlyFrom(product.finishes, COLORS)) errors.finishes = 'Choose at least one finish.';
  if (!BADGES.includes(product.badge)) errors.badge = 'Choose None, New or Sale.';
  if (product.size.length && (product.size.length !== 3 || !product.size.every((cm) => isPositive(cm, 1000)))) {
    errors.size = 'Enter width, depth and height (in cm), or leave all three empty.';
  }
  if (product.weight !== null && !isPositive(product.weight, 2000)) errors.weight = 'Enter the weight in kg.';
  if (!Number.isInteger(product.stockQuantity) || product.stockQuantity < 0 || product.stockQuantity > 100000) {
    errors.stockQuantity = 'Enter a stock quantity between 0 and 100,000.';
  }

  const rawOffer = raw.offer && typeof raw.offer === 'object' ? raw.offer : null;
  const offerEnabled = rawOffer?.enabled === true;
  const offer = {
    enabled: offerEnabled,
    title: text(rawOffer?.title).slice(0, 100),
    description: text(rawOffer?.description).slice(0, 500),
    discountType: rawOffer?.discountType === 'fixed' ? 'fixed' : 'percentage',
    // A missing value must not become NaN (it would fail to save even with the offer switched off).
    discountValue: Number.isFinite(Number(rawOffer?.discountValue)) ? Number(rawOffer.discountValue) : 0,
    startAt: rawOffer?.startAt ? new Date(rawOffer.startAt) : null,
    endAt: rawOffer?.endAt ? new Date(rawOffer.endAt) : null,
  };

  if (offerEnabled) {
    if (!Number.isFinite(offer.discountValue) || offer.discountValue <= 0) {
      errors.offerDiscountValue = 'Offer discount must be greater than zero.';
    } else if (offer.discountType === 'percentage' && offer.discountValue > 100) {
      errors.offerDiscountValue = 'Percentage discount cannot exceed 100%.';
    } else if (offer.discountType === 'fixed' && offer.discountValue > product.price) {
      errors.offerDiscountValue = 'Fixed discount cannot exceed the product price.';
    }
    if (!offer.startAt || Number.isNaN(offer.startAt.getTime())) errors.offerStartAt = 'Enter a valid offer start date and time.';
    if (!offer.endAt || Number.isNaN(offer.endAt.getTime())) errors.offerEndAt = 'Enter a valid offer end date and time.';
    if (offer.startAt && offer.endAt && !Number.isNaN(offer.startAt.getTime()) && !Number.isNaN(offer.endAt.getTime()) && offer.endAt.getTime() <= offer.startAt.getTime()) {
      errors.offerEndAt = 'Offer end date and time must be later than the start.';
    }
  }

  assertValid(errors);
  return { ...product, offer };
}