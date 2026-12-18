import { api } from './api';
import { fetchSession } from './authService';
import { fetchPosts } from './contentService';
import { fetchCartCoupons } from './couponService';
import { fetchProducts } from './productService';
import { applyServerCategories } from '../data/filterOptions';

const CACHE_KEY = 'luxora:startup-cache';
const WAIT_MS = 5000;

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
  settings: null,
  products: null,
  nextProductId: null,
  coupons: null,
  posts: null,
  user: null,
  sessionKnown: false,
  online: false,
};

let sessionRequest = Promise.resolve(null);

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

export const getStartupData = () => startup;

export function setStartupLogo(logo) {
  startup = { ...startup, settings: { ...(startup.settings ?? {}), logo } };
  try {
    const cached = readCache();
    writeCache({ ...cached, settings: startup.settings });
  } catch (_error) {
    // Storage can be unavailable; the in-memory startup value still updates.
  }
}

export const waitForSession = () => sessionRequest;