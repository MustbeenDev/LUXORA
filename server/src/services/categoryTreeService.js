/**
 * Category tree helpers (Daraz-style categories, up to 3 levels).
 *
 *   Level 1  Home & Living
 *   Level 2    Furniture
 *   Level 3      Sofas
 *
 * A product is placed in the deepest category available ("leaf"); it then also
 * shows on its parent and grand-parent category pages.
 */
import Category from '../models/Category.js';
import { slugify } from '../utils/catalog.js';

export const MAX_CATEGORY_DEPTH = 3;

/** Icons an admin can pick for a category (the shop maps each key to an icon). */
export const CATEGORY_ICONS = [
  'sofa', 'bed', 'armchair', 'lamp', 'utensils', 'briefcase', 'trees', 'bath', 'home', 'paint',
  'tv', 'smartphone', 'laptop', 'headphones', 'camera', 'watch', 'shirt', 'gem', 'baby', 'gamepad',
  'heart-pulse', 'sparkles', 'shopping-basket', 'apple', 'dumbbell', 'bike', 'car', 'book', 'paw', 'gift',
  'wrench', 'tag',
];

const id = (value) => (value ? String(value) : null);

export const isLive = (category) => category?.status === 'active' && category?.approvalStatus === 'approved';

/** Lookup tables for a list of categories. */
export function indexCategories(categories) {
  const byId = new Map();
  const bySlug = new Map();
  const children = new Map();

  for (const category of categories) {
    byId.set(id(category._id), category);
    bySlug.set(category.slug, category);
  }
  for (const category of categories) {
    const parentId = id(category.parent);
    if (parentId && byId.has(parentId)) {
      if (!children.has(parentId)) children.set(parentId, []);
      children.get(parentId).push(category);
    }
  }
  return { byId, bySlug, children };
}

/** [root, …, category] — stops on a broken link or a loop. */
export function pathOf(category, byId) {
  const path = [];
  const seen = new Set();
  let current = category;
  while (current && !seen.has(id(current._id)) && path.length <= MAX_CATEGORY_DEPTH + 1) {
    seen.add(id(current._id));
    path.unshift(current);
    current = current.parent ? byId.get(id(current.parent)) : null;
  }
  return path;
}

export const levelOf = (category, byId) => pathOf(category, byId).length;

/** How many levels a category and its sub-categories use (1 = no sub-categories). */
export function heightOf(category, children) {
  const kids = children.get(id(category._id)) || [];
  return 1 + (kids.length ? Math.max(...kids.map((kid) => heightOf(kid, children))) : 0);
}

/** The category and everything below it. */
export function subtreeOf(category, children) {
  const out = [category];
  for (const kid of children.get(id(category._id)) || []) out.push(...subtreeOf(kid, children));
  return out;
}

/** Live in the shop: the category and all its parents are active and approved. */
export function isLiveInTree(category, byId) {
  const path = pathOf(category, byId);
  // The path must reach a real top-level category (a missing parent = hidden branch).
  return path.length > 0 && !path[0].parent && path.every(isLive);
}

export async function loadCategoryIndex(filter = {}) {
  const categories = await Category.find(filter).lean();
  return { categories, ...indexCategories(categories) };
}

/** The name key that keeps names unique among siblings. */
export function nameKeyFor(name, parentId) {
  const lower = String(name).toLowerCase();
  return parentId ? `${parentId}:${lower}` : lower;
}

/**
 * A free slug for a new sub-category: "sofas", else "<parent-slug>-sofas", else "-2", "-3"…
 */
export async function uniqueChildSlug(name, parentSlug) {
  const base = slugify(name);
  const candidates = [base, slugify(`${parentSlug} ${name}`)];
  for (const candidate of candidates) {
    if (candidate && !(await Category.exists({ slug: candidate }))) return candidate;
  }
  for (let n = 2; n < 200; n += 1) {
    const candidate = `${candidates[1]}-${n}`;
    if (!(await Category.exists({ slug: candidate }))) return candidate;
  }
  return `${candidates[1]}-${Date.now()}`;
}

/** Every slug in the subtree of `slug` (itself included). */
export async function descendantSlugs(slug) {
  const { bySlug, children } = await loadCategoryIndex();
  const category = bySlug.get(slug);
  return category ? subtreeOf(category, children).map((item) => item.slug) : [slug];
}