import { useState } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { getChildren, getTopCategories, useCategoryTreeVersion } from '../../data/categoryTree';
import CategoryIcon from './CategoryIcon';

/**
 * Daraz-style category list. Point at (or tab to) a category to see its sub-categories
 * in a panel beside it, then at a sub-category to see the level below. Every name is a
 * link to its category page (/category/:slug).
 *
 * Used in the header ("Categories" in CategoryBar) and next to the home page banner.
 *
 * `onNavigate` — called when a link is chosen (to close a dropdown).
 * `maxItems`   — show only the first N main categories, then an "All products" link.
 * `footer`     — optional element under the list.
 */
const itemClass = (active) =>
  `flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] leading-5 transition-colors ${
    active ? 'bg-page text-olive' : 'text-ink hover:bg-page hover:text-olive'
  }`;

export default function CategoryMenu({ onNavigate, maxItems, className = '', footer = null }) {
  useCategoryTreeVersion();
  const [activeTop, setActiveTop] = useState('');
  const [activeSub, setActiveSub] = useState('');

  const top = getTopCategories();
  if (!top.length) return null;

  const shown = maxItems ? top.slice(0, maxItems) : top;
  const topCategory = top.find((category) => category.slug === activeTop);
  const subs = activeTop ? getChildren(activeTop) : [];
  const subCategory = subs.find((category) => category.slug === activeSub);
  const leaves = activeSub ? getChildren(activeSub) : [];

  const openTop = (slug) => {
    setActiveTop(slug);
    setActiveSub('');
  };
  const close = () => {
    setActiveTop('');
    setActiveSub('');
  };
  const choose = () => {
    close();
    onNavigate?.();
  };

  return (
    <div className={`relative ${className}`} onMouseLeave={close}>
      <ul className="py-1.5" aria-label="Categories">
        {shown.map((category) => {
          const hasKids = getChildren(category.slug).length > 0;
          return (
            <li key={category.slug}>
              <Link
                to={`/category/${category.slug}`}
                onClick={choose}
                onMouseEnter={() => openTop(category.slug)}
                onFocus={() => openTop(category.slug)}
                className={itemClass(activeTop === category.slug)}
              >
                <CategoryIcon icon={category.icon} slug={category.slug} className="h-4 w-4 shrink-0 text-olive" />
                <span className="min-w-0 flex-1 truncate">{category.name}</span>
                {hasKids && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />}
              </Link>
            </li>
          );
        })}
        {maxItems && top.length > maxItems && (
          <li>
            <Link to="/shop" onClick={choose} onMouseEnter={close} className={`${itemClass(false)} font-medium text-olive`}>
              <span className="flex-1">All products</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </li>
        )}
      </ul>
      {footer}

      {topCategory && subs.length > 0 && (
        <div className="absolute left-full top-0 z-50 flex min-h-full overflow-hidden rounded-r-lg border border-line bg-card shadow-[0_18px_40px_-18px_rgba(36,35,31,0.35)]">
          <ul className="w-56 py-1.5" aria-label={`${topCategory.name} sub-categories`}>
            <li>
              <Link
                to={`/category/${topCategory.slug}`}
                onClick={choose}
                onMouseEnter={() => setActiveSub('')}
                className="flex items-center justify-between gap-2 px-4 pb-2 pt-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-olive hover:text-ink"
              >
                All in {topCategory.name}
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </li>
            {subs.map((category) => {
              const hasKids = getChildren(category.slug).length > 0;
              return (
                <li key={category.slug}>
                  <Link
                    to={`/category/${category.slug}`}
                    onClick={choose}
                    onMouseEnter={() => setActiveSub(category.slug)}
                    onFocus={() => setActiveSub(category.slug)}
                    className={itemClass(activeSub === category.slug)}
                  >
                    <span className="min-w-0 flex-1 truncate">{category.name}</span>
                    {hasKids && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />}
                  </Link>
                </li>
              );
            })}
          </ul>

          {subCategory && leaves.length > 0 && (
            <ul className="w-56 border-l border-line py-1.5" aria-label={`${subCategory.name} sub-categories`}>
              <li>
                <Link
                  to={`/category/${subCategory.slug}`}
                  onClick={choose}
                  className="flex items-center justify-between gap-2 px-4 pb-2 pt-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-olive hover:text-ink"
                >
                  All in {subCategory.name}
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </li>
              {leaves.map((category) => (
                <li key={category.slug}>
                  <Link to={`/category/${category.slug}`} onClick={choose} className={itemClass(false)}>
                    <span className="min-w-0 flex-1 truncate">{category.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}