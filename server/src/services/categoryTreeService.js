import Category from '../models/Category.js';
import { slugify } from '../utils/catalog.js';

export const MAX_CATEGORY_DEPTH = 3;

export const CATEGORY_ICONS = [
  'sofa', 'bed', 'armchair', 'lamp', 'utensils', 'briefcase', 'trees', 'bath', 'home', 'paint',
  'tv', 'smartphone', 'laptop', 'headphones', 'camera', 'watch', 'shirt', 'gem', 'baby', 'gamepad',
  'heart-pulse', 'sparkles', 'shopping-basket', 'apple', 'dumbbell', 'bike', 'car', 'book', 'paw', 'gift',
  'wrench', 'tag', 'shopping-bag',
];

const id = (value) => (value ? String(value) : null);

export const isLive = (category) => category?.status === 'active' && category?.approvalStatus === 'approved';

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

export function heightOf(category, children) {
  const kids = children.get(id(category._id)) || [];
  return 1 + (kids.length ? Math.max(...kids.map((kid) => heightOf(kid, children))) : 0);
}

export function subtreeOf(category, children) {
  const out = [category];
  for (const kid of children.get(id(category._id)) || []) out.push(...subtreeOf(kid, children));
  return out;
}

export function isLiveInTree(category, byId) {
  const path = pathOf(category, byId);
  return path.length > 0 && !path[0].parent && path.every(isLive);
}

export async function loadCategoryIndex(filter = {}) {
  const categories = await Category.find(filter).lean();
  return { categories, ...indexCategories(categories) };
}

export function nameKeyFor(name, parentId) {
  const lower = String(name).toLowerCase();
  return parentId ? `${parentId}:${lower}` : lower;
}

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

export async function descendantSlugs(slug) {
  const { bySlug, children } = await loadCategoryIndex();
  const category = bySlug.get(slug);
  return category ? subtreeOf(category, children).map((item) => item.slug) : [slug];
}