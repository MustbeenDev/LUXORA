/**
 * The shop's category tree (Daraz-style: category → sub-category → sub-sub-category).
 *
 * Filled at start-up from GET /api/categories (see applyServerCategories in
 * filterOptions.js) and again after an admin changes categories. Until the server
 * answers, the default categories in filterOptions.js are used as top-level ones.
 *
 * A product belongs to one category (its deepest level) and also shows on the pages
 * of that category's parents.
 */
import { useSyncExternalStore } from 'react';

let list = []; // [{ id, slug, name, description, icon, parentSlug, level, sortOrder }]
let bySlug = new Map();
let childrenOf = new Map(); // parent slug ('' = top level) → [category]
let version = 0;
const listeners = new Set();

function rebuild(next) {
  list = next;
  bySlug = new Map(next.map((category) => [category.slug, category]));
  childrenOf = new Map();
  for (const category of next) {
    const key = category.parentSlug && bySlug.has(category.parentSlug) ? category.parentSlug : '';
    if (!childrenOf.has(key)) childrenOf.set(key, []);
    childrenOf.get(key).push(category);
  }
  for (const kids of childrenOf.values()) {
    kids.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100) || a.name.localeCompare(b.name));
  }
  version += 1;
  listeners.forEach((listener) => listener());
}

/** Replaces the tree. Accepts server rows ({ slug, name, parentSlug | parentId, … }). */
export function setCategoryTree(categories) {
  if (!Array.isArray(categories)) return;
  const byId = new Map(categories.map((category) => [String(category.id), category]));
  rebuild(
    categories
      .filter((category) => category?.slug && category?.name)
      .map((category) => ({
        id: category.id ? String(category.id) : category.slug,
        slug: category.slug,
        name: category.name,
        description: category.description || '',
        icon: category.icon || '',
        sortOrder: category.sortOrder ?? 100,
        parentSlug: category.parentSlug ?? (category.parentId ? byId.get(String(category.parentId))?.slug ?? null : null),
      })),
  );
}

export const getCategories = () => list;
export const getCategory = (slug) => bySlug.get(slug) || null;

/** Sub-categories of `slug`, or the top-level categories when `slug` is empty. */
export const getChildren = (slug = '') => childrenOf.get(slug || '') || [];
export const getTopCategories = () => getChildren('');
export const hasChildren = (slug) => getChildren(slug).length > 0;

/** [top level, …, the category] */
export function getCategoryPath(slug) {
  const path = [];
  const seen = new Set();
  let current = bySlug.get(slug);
  while (current && !seen.has(current.slug) && path.length < 5) {
    seen.add(current.slug);
    path.unshift(current);
    current = current.parentSlug ? bySlug.get(current.parentSlug) : null;
  }
  return path;
}

export const getCategoryLevel = (slug) => getCategoryPath(slug).length;

/** "Home & Living › Furniture › Sofas" (falls back to a readable slug). */
export function getCategoryPathLabel(slug, separator = ' › ') {
  const path = getCategoryPath(slug);
  if (path.length) return path.map((category) => category.name).join(separator);
  return slug ? String(slug).replaceAll('-', ' ') : '';
}

const descendantCache = new Map();
let cacheVersion = -1;

/** The category and all categories below it (a Set of slugs). */
export function getDescendantSlugs(slug) {
  if (cacheVersion !== version) {
    descendantCache.clear();
    cacheVersion = version;
  }
  if (!descendantCache.has(slug)) {
    const out = new Set([slug]);
    const stack = [slug];
    while (stack.length) {
      for (const kid of getChildren(stack.pop())) {
        if (!out.has(kid.slug)) {
          out.add(kid.slug);
          stack.push(kid.slug);
        }
      }
    }
    descendantCache.set(slug, out);
  }
  return descendantCache.get(slug);
}

/** The categories in menu order with their depth (0 = top level). */
export function getCategoryRows() {
  const rows = [];
  const walk = (parent, depth) => {
    for (const category of getChildren(parent)) {
      rows.push({ ...category, depth });
      if (depth < 4) walk(category.slug, depth + 1);
    }
  };
  walk('', 0);
  return rows;
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Re-renders the component when the category tree changes; returns a version number. */
export function useCategoryTreeVersion() {
  return useSyncExternalStore(subscribe, () => version);
}