import { useRef, useState } from 'react';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { getCategoryPath, getTopCategories, useCategoryTreeVersion } from '../../data/categoryTree';
import { useClickOutside } from '../../hooks/useClickOutside';
import CategoryMenu from './CategoryMenu';
import Container from './Container';

/**
 * Second header row on large screens (Daraz-style): a "Categories" menu with all levels,
 * then quick links to the main categories. Hidden when there are no categories.
 * Categories are managed in Admin → Categories.
 */
export default function CategoryBar() {
  useCategoryTreeVersion();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();

  useClickOutside(ref, () => setOpen(false), open);

  const top = getTopCategories();
  if (!top.length) return null;

  // On a category page, underline its main category.
  const currentSlug = pathname.startsWith('/category/') ? decodeURIComponent(pathname.slice('/category/'.length)) : '';
  const currentTop = currentSlug ? getCategoryPath(currentSlug)[0]?.slug : '';

  return (
    <div id="category-bar" className="hidden border-t border-line bg-card lg:block">
      <Container className="flex h-[42px] items-center gap-6">
        <div
          ref={ref}
          className="relative flex h-full shrink-0 items-center"
          onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setOpen(false)}
        >
          <button
            type="button"
            aria-expanded={open}
            aria-controls="category-menu"
            onClick={() => setOpen((value) => !value)}
            className="flex h-full items-center gap-2 pr-1 text-[13.5px] font-semibold text-ink hover:text-olive"
          >
            <LayoutGrid className="h-4 w-4 text-olive" strokeWidth={2} aria-hidden="true" />
            Categories
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          {open && (
            <div id="category-menu" className="absolute left-0 top-full z-50">
              <CategoryMenu
                onNavigate={() => setOpen(false)}
                className="w-64 rounded-b-lg border border-line bg-card shadow-[0_18px_40px_-18px_rgba(36,35,31,0.35)]"
              />
            </div>
          )}
        </div>

        <span className="h-5 w-px shrink-0 bg-line" aria-hidden="true" />

        {/* Main categories; the ones that don't fit wrap onto a hidden second line. */}
        <nav aria-label="Main categories" className="min-w-0 flex-1">
          <ul className="flex h-[42px] flex-wrap content-start items-center gap-x-6 overflow-hidden">
            {top.map((category) => {
              const active = category.slug === currentTop;
              return (
                <li key={category.slug} className="flex h-[42px] items-center">
                  <Link
                    to={`/category/${category.slug}`}
                    aria-current={category.slug === currentSlug ? 'page' : undefined}
                    className={`whitespace-nowrap text-[13px] transition-colors ${
                      active ? 'font-semibold text-olive' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {category.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <Link to="/shop" className="shrink-0 text-[12.5px] font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
          All products
        </Link>
      </Container>
    </div>
  );
}