/**
 * Data the whole website needs before the first page shows: store settings, products, blog articles,
 * the cart's coupons and who is signed in.
 * main.jsx loads it once (all at the same time, while the site's code downloads), then opens the site.
 *
 * The last copy that came from the server is kept in this browser. If the server is slow or down,
 * the site opens with that copy (or with the products in src/data/products.js on a first visit),
 * so visitors never see a blank page.
 */
import { api } from './api';
import { fetchSession } from './authService';
import { fetchPosts } from './contentService';
import { fetchCartCoupons } from './couponService';
import { fetchProducts } from './productService';
import { applyServerCategories } from '../data/filterOptions';

const CACHE_KEY = 'luxora:startup-cache';
const WAIT_MS = 5000; // open the site after this long even if the server hasn't answered

// Kept in the browser before the server stored this data — no longer used.
const OLD_KEYS = [
  'luxora:products',
  'luxora:settings',
  'luxora:orders',
  'luxora:coupons',
  'luxora:posts',
  'luxora:messages',
  'luxora:reviews',
];

let startup = {
  settings: null, // null = use the defaults in src/data/storeSettings.js
  products: null, // null = use src/data/products.js
  nextProductId: null,
  coupons: null, // codes suggested in the cart + the code saved in this browser's cart
  posts: null, // null = use src/data/blogPosts.js
  user: null,
  sessionKnown: false, // false = the server hadn't said who is signed in when the site opened
  online: false, // true = products and settings came from the server just now
};

// Who is signed in. Never fails: no answer means "guest".
let sessionRequest = Promise.resolve(null);

// Resolves when loadStartupData() has finished (src/data/storeSettings.js waits for it).
let markLoaded;
export const startupLoaded = new Promise((resolve) => {
  markLoaded = resolve;
});

function readCache() {
  try {
    return JSON.parse(window.localStorage.getItem(CACHE_KEY)) ?? {};
  } catch {
    return {};
  }
}

/** The coupon code saved in this browser's cart (see ShopProvider), so the server can check it again. */
function readSavedCoupon() {
  try {
    const code = JSON.parse(window.localStorage.getItem('luxora:coupon'));
    return typeof code === 'string' ? code : '';
  } catch {
    return '';
  }
}

function writeCache(data) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    OLD_KEYS.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Storage blocked or full: the site still works, it just can't open offline.
  }
}

/** Loads everything at once. Never throws. */
export async function loadStartupData() {
  const answers = {};
  const keep = (name, promise) =>
    promise.then(
      (value) => {
        answers[name] = value;
      },
      () => {},
    );

  sessionRequest = fetchSession().catch(() => null);
  const requests = Promise.all([
    keep('catalog', fetchProducts()),
    keep('settings', api.get('/settings')),
    keep('coupons', fetchCartCoupons(readSavedCoupon())),
    keep('posts', fetchPosts()),
    keep('user', sessionRequest),
    keep('categories', api.get('/categories')),
  ]);
  await Promise.race([requests, new Promise((resolve) => setTimeout(resolve, WAIT_MS))]);

  const online = Boolean(answers.catalog && answers.settings);
  const cached = readCache();

  // Live product categories (Admin → Categories) for the shop filters and forms.
  const categories = answers.categories?.categories ?? cached.categories ?? null;
  applyServerCategories(categories);
  const catalog = answers.catalog ?? cached;
  const settings = answers.settings ? answers.settings.settings : cached.settings;

  startup = {
    settings: settings ?? null,
    products: catalog.products ?? null,
    nextProductId: catalog.nextId ?? null,
    coupons: answers.coupons ?? cached.coupons ?? null,
    posts: answers.posts ?? cached.posts ?? null,
    user: answers.user ?? null,
    sessionKnown: 'user' in answers,
    online,
  };
  if (online) {
    const { products, nextProductId: nextId, settings: savedSettings, coupons, posts } = startup;
    // Draft articles (admins only) are never kept in the browser copy.
    writeCache({
      products,
      nextId,
      settings: savedSettings,
      coupons,
      posts: posts?.filter((post) => !post.draft) ?? null,
      categories,
    });
  }
  markLoaded();
}

/** What loadStartupData() found. */
export const getStartupData = () => startup;

/** Updates live startup settings after an admin saves the store logo. */
export function setStartupLogo(logo) {
  startup = { ...startup, settings: { ...(startup.settings ?? {}), logo } };
  try {
    const cached = readCache();
    writeCache({ ...cached, settings: startup.settings });
  } catch (_error) {
    // Storage can be unavailable; the in-memory startup value still updates.
  }
}

/** Resolves with the signed-in user (or null) once the server answers. */
export const waitForSession = () => sessionRequest;