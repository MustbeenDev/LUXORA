import { useMemo, useState } from 'react';

/**
 * Daraz-style category choice: Category → Sub-category → Sub-sub-category.
 * A new select appears when the chosen category has sub-categories.
 *
 * `categories`: [{ slug, name, parentSlug } or { id, slug, name, parentId }]
 * `value`: the chosen category's slug ('' while a deeper level still has to be chosen).
 * `requireLeaf` (default): only the deepest level counts as a choice.
 *
 * Give the picker a `key` when the form is reset, so it starts empty again.
 */

const LEVEL_LABELS = ['Category', 'Sub-category', 'Sub-sub-category'];

function indexCategories(categories) {
  const byId = new Map(categories.map((category) => [String(category.id ?? category.slug), category]));
  const bySlug = new Map();
  const kids = new Map();

  for (const category of categories) bySlug.set(category.slug, category);
  for (const category of categories) {
    const parentSlug =
      category.parentSlug ?? (category.parentId ? byId.get(String(category.parentId))?.slug : null) ?? '';
    const key = parentSlug && bySlug.has(parentSlug) ? parentSlug : '';
    if (!kids.has(key)) kids.set(key, []);
    kids.get(key).push({ ...category, parentSlug: key });
  }
  for (const list of kids.values()) list.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100) || a.name.localeCompare(b.name));

  const parentOf = new Map();
  for (const [parent, list] of kids) for (const category of list) parentOf.set(category.slug, parent);
  return { bySlug, kids, parentOf };
}

function pathFor(slug, parentOf) {
  const path = [];
  const seen = new Set();
  let current = slug;
  while (current && !seen.has(current) && path.length < 5) {
    seen.add(current);
    path.unshift(current);
    current = parentOf.get(current) || '';
  }
  return path;
}

export default function CategoryPicker({
  categories = [],
  value = '',
  onChange,
  disabled = false,
  requireLeaf = true,
  idPrefix = 'category',
  selectClassName = '',
  labelClassName = 'mb-1 block text-[12px] font-medium text-muted',
  layout = 'row',
  showLabels = true,
}) {
  const { bySlug, kids, parentOf } = useMemo(() => indexCategories(categories), [categories]);
  const [draft, setDraft] = useState([]);

  // A saved value that is no longer in the list (e.g. an older category) still shows.
  const unknown = value && !bySlug.has(value);
  const path = value ? (unknown ? [value] : pathFor(value, parentOf)) : draft;

  const choose = (level, slug) => {
    const next = slug ? [...path.slice(0, level), slug] : path.slice(0, level);
    const last = next[next.length - 1] || '';
    const isLeaf = last && !(kids.get(last)?.length);
    setDraft(next);
    onChange(last && (isLeaf || !requireLeaf) ? last : '');
  };

  const levels = [];
  for (let level = 0; level < 3; level += 1) {
    const parent = level === 0 ? '' : path[level - 1];
    if (level > 0 && (!parent || !(kids.get(parent)?.length))) break;
    const options = kids.get(parent) || [];
    levels.push({ level, options });
  }

  const last = path[path.length - 1];
  const needsDeeper = requireLeaf && last && kids.get(last)?.length > 0;

  return (
    <div>
      <div className={layout === 'row' ? 'grid gap-3 sm:grid-cols-3' : 'space-y-2'}>
        {levels.map(({ level, options }) => (
          <div key={level}>
            {showLabels && (
              <label htmlFor={`${idPrefix}-level-${level}`} className={labelClassName}>
                {LEVEL_LABELS[level]}
              </label>
            )}
            <select
              id={`${idPrefix}-level-${level}`}
              value={path[level] || ''}
              disabled={disabled}
              onChange={(event) => choose(level, event.target.value)}
              className={`${selectClassName} disabled:cursor-not-allowed disabled:opacity-70`}
            >
              <option value="">{level === 0 ? 'Choose a category' : `Choose a ${LEVEL_LABELS[level].toLowerCase()}`}</option>
              {level === 0 && unknown && <option value={value}>{String(value).replaceAll('-', ' ')} (current)</option>}
              {options.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                  {kids.get(category.slug)?.length ? ' ›' : ''}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {needsDeeper && !disabled && (
        <p className="mt-1.5 text-[12px] text-muted">
          Choose a sub-category of “{bySlug.get(last)?.name || last}”.
        </p>
      )}
    </div>
  );
}