/**
 * Extra information for the product detail page (/product/:slug).
 *
 * ⚠️ Sample copy — replace dimensions, care text and features with your real product information.
 *
 * 👉 GALLERY IMAGES: each product page shows the main photo plus extra angles:
 *    /public/images/product-1.jpg      (main photo, also used on the shop grid)
 *    /public/images/product-1-2.jpg    (angle 2)
 *    /public/images/product-1-3.jpg    (angle 3)
 *    /public/images/product-1-4.jpg    (angle 4)
 *    Change GALLERY_SIZE to show fewer or more photos per product.
 */
import { STORE_SETTINGS } from './storeSettings';

export const GALLERY_SIZE = 4;

/** Free Standard Delivery from this cart subtotal, and the return window in days.
 *  Change them in Admin → Settings (defaults in src/data/storeSettings.js). */
export const FREE_SHIPPING_THRESHOLD = STORE_SETTINGS.delivery.freeOver;

export const RETURN_DAYS = STORE_SETTINGS.delivery.returnDays;

/**
 * Per-product specs.
 * size      [width, depth, height] in cm
 * weight    kg
 * finishes  COLOR_OPTIONS values (src/data/filterOptions.js) — the first one is the default
 */
export const PRODUCT_SPECS = {
  1: { size: [78, 142, 74], weight: 22, finishes: ['cream', 'beige', 'grey'] },
  2: { size: [290, 165, 72], weight: 85, finishes: ['beige', 'grey', 'cream'] },
  3: { size: [90, 90, 35], weight: 68, finishes: ['beige', 'cream'] },
  4: { size: [72, 80, 78], weight: 14, finishes: ['cream', 'beige', 'olive'] },
  5: { size: [140, 140, 75], weight: 48, finishes: ['brown', 'black'] },
  6: { size: [120, 40, 190], weight: 11, finishes: ['black', 'grey'] },
  7: { size: [176, 215, 110], weight: 62, finishes: ['brown', 'grey'] },
  8: { size: [24, 24, 38], weight: 2.5, finishes: ['cream', 'beige', 'black'] },
  9: { size: [80, 82, 76], weight: 18, finishes: ['cream', 'beige'] },
  10: { size: [170, 218, 120], weight: 58, finishes: ['grey', 'beige', 'olive'] },
  11: { size: [50, 40, 55], weight: 14, finishes: ['brown', 'beige'] },
  12: { size: [52, 54, 80], weight: 6, finishes: ['beige', 'brown', 'black'] },
  13: { size: [45, 45, 55], weight: 16, finishes: ['black', 'cream'] },
  14: { size: [65, 65, 115], weight: 15, finishes: ['black', 'grey'] },
  15: { size: [120, 60, 75], weight: 32, finishes: ['brown', 'black'] },
  16: { size: [70, 200, 35], weight: 28, finishes: ['brown'] },
  17: { size: [160, 90, 74], weight: 40, finishes: ['grey', 'black'] },
  18: { size: [75, 80, 78], weight: 9, finishes: ['beige', 'brown'] },
  19: { size: [240, 105, 76], weight: 70, finishes: ['olive', 'grey', 'beige'] },
  20: { size: [90, 35, 180], weight: 30, finishes: ['black'] },
  21: { size: [30, 30, 52], weight: 4, finishes: ['cream', 'black'] },
  22: { size: [180, 45, 78], weight: 55, finishes: ['brown', 'beige'] },
  23: { size: [200, 300, 1.5], weight: 18, finishes: ['grey', 'beige', 'cream'] },
  24: { size: [55, 56, 80], weight: 4, finishes: ['olive', 'black', 'cream'] },
};

/** Care instructions by material (shown in the "Care & Assembly" tab). */
export const MATERIAL_CARE = {
  wood: 'Dust with a soft, dry cloth. Wipe spills straight away and keep away from direct heat and strong sunlight.',
  fabric: 'Vacuum regularly with a soft brush. Blot spills with a clean, damp cloth — do not rub. Professional cleaning recommended.',
  metal: 'Wipe with a soft, damp cloth and dry thoroughly. Avoid abrasive cleaners.',
  marble: 'Use coasters and wipe spills quickly. Clean with a pH-neutral stone cleaner and re-seal every 6–12 months.',
  plastic: 'Wash with mild soap and water. Suitable for outdoor use; store covered in harsh weather.',
};

export const DEFAULT_CARE = 'Wipe with a soft, dry or slightly damp cloth. Avoid harsh chemicals.';

/** Category-level copy used for the description and assembly notes. */
export const CATEGORY_DETAILS = {
  'living-room': {
    story:
      'Designed for slow mornings and long evenings, this piece brings calm, natural texture to the living room and pairs easily with the rest of the collection.',
    assembly: 'Minimal assembly — legs attach in minutes. Tools included.',
    warrantyYears: 2,
  },
  bedroom: {
    story:
      'Made for restful spaces, it combines quiet proportions with warm materials to create a bedroom that feels considered and comfortable.',
    assembly: 'Assembly required (approx. 30–45 minutes). Tools and instructions included.',
    warrantyYears: 2,
  },
  'dining-room': {
    story:
      'Built for gathering, it balances everyday durability with a refined silhouette that sits beautifully in any dining space.',
    assembly: 'Light assembly required. Tools included.',
    warrantyYears: 2,
  },
  office: {
    story:
      'A focused, functional design for the home office — practical where it matters and calm to look at all day.',
    assembly: 'Assembly required (approx. 20–30 minutes). Tools included.',
    warrantyYears: 2,
  },
  outdoor: {
    story:
      'Made to live outside, with weather-resistant materials and a relaxed silhouette for terraces, balconies and gardens.',
    assembly: 'Delivered pre-assembled or with simple bolt-on parts. Tools included.',
    warrantyYears: 1,
  },
};