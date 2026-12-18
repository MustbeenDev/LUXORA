import { Fragment, useEffect, useState } from 'react';
import { ChevronRight, SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import CategoryIcon from '../componentscopy/common/CategoryIcon';
import Container from '../componentscopy/common/Container';
import FilterSidebar from '../componentscopy/shop/FilterSidebar';
import Pagination from '../componentscopy/shop/Pagination';
import ProductGrid from '../componentscopy/shop/ProductGrid';
import ProductToolbar from '../componentscopy/shop/ProductToolbar';
import { getCategory, getCategoryPath, getChildren, useCategoryTreeVersion } from '../data/categoryTree';
import { BRAND } from '../data/siteConfig';
import { useShop } from '../hooks/useShop';
import { scrollToSection } from '../utils/scroll';

const Separator = () => <ChevronRight className="h-3 w-3 shrink-0 text-muted/60" aria-hidden="true" />;

/**
 * Route: /category/:slug — one category with everything in its sub-categories
 * (Daraz-style): breadcrumb, sub-category shortcuts, filters (price, rating …),
 * sorting and pages. Categories are managed in Admin → Categories.
 */
export default function Category() {
  const { slug = '' } = useParams();
  useCategoryTreeVersion();
  const {
    categoryScope,
    setCategoryScope,
    clearFilters,
    facetCounts,
    pageItems,
    view,
    currentPage,
    totalPages,
    setPage,
    totalResults,
    rangeStart,
    rangeEnd,
  } = useShop();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const category = getCategory(slug);
  const exists = Boolean(category);
  const path = getCategoryPath(slug);
  const subCategories = getChildren(slug);

  // Limit the shop to this category while the page is open.
  useEffect(() => {
    if (!exists) return undefined;
    setCategoryScope(slug);
    return () => setCategoryScope(null);
  }, [slug, exists, setCategoryScope]);

  if (!category) {
    return (
      <Container className="py-20 text-center">
        <title>{`Category not found | ${BRAND.name}`}</title>
        <SearchX className="mx-auto h-10 w-10 text-muted" strokeWidth={1.5} aria-hidden="true" />
        <h1 className="mt-4 font-serif text-[32px] text-ink">Category not found</h1>
        <p className="mx-auto mt-2 max-w-md text-[14px] text-muted">
          This category doesn’t exist or isn’t available right now.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex h-11 items-center rounded-md bg-ink px-6 text-[14px] font-semibold text-white hover:opacity-90"
        >
          Browse all products
        </Link>
      </Container>
    );
  }

  const ready = categoryScope === slug; // the products below belong to this category
  const itemCount = facetCounts.categories[slug] ?? 0;

  const handlePageChange = (page) => {
    setPage(page);
    scrollToSection('products');
  };

  const handleApplyFilters = () => {
    setFiltersOpen(false);
    scrollToSection('products');
  };

  return (
    <>
      <title>{`${category.name} | ${BRAND.name}`}</title>
      <meta
        name="description"
        content={category.description || `Shop ${category.name} at ${BRAND.name}: compare sellers, prices and ratings.`}
      />

      <section aria-labelledby="category-title" className="border-b border-line bg-page/60">
        <Container className="pb-6 pt-4 lg:pb-7">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
              <li>
                <Link to="/" className="hover:text-ink">
                  Home
                </Link>
              </li>
              <Separator />
              <li>
                <Link to="/shop" className="hover:text-ink">
                  Shop
                </Link>
              </li>
              {path.map((item) => (
                <Fragment key={item.slug}>
                  <Separator />
                  <li>
                    {item.slug === slug ? (
                      <span aria-current="page" className="font-medium text-ink">
                        {item.name}
                      </span>
                    ) : (
                      <Link to={`/category/${item.slug}`} className="hover:text-ink">
                        {item.name}
                      </Link>
                    )}
                  </li>
                </Fragment>
              ))}
            </ol>
          </nav>

          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-card text-olive ring-1 ring-line">
              <CategoryIcon icon={path[0]?.icon || category.icon} slug={path[0]?.slug || slug} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 id="category-title" className="font-serif text-[30px] leading-tight text-ink sm:text-[36px]">
                {category.name}
              </h1>
              <p className="mt-0.5 text-[13px] text-muted">
                {ready ? `${itemCount} item${itemCount === 1 ? '' : 's'} found` : 'Loading…'}
                {category.description ? ` · ${category.description}` : ''}
              </p>
            </div>
          </div>

          {subCategories.length > 0 && (
            <ul className="mt-5 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible" aria-label={`${category.name} sub-categories`}>
              {subCategories.map((sub) => (
                <li key={sub.slug} className="shrink-0">
                  <Link
                    to={`/category/${sub.slug}`}
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-card px-4 text-[13px] text-ink hover:border-olive hover:text-olive"
                  >
                    {sub.name}
                    <span className="text-[11.5px] text-muted">{facetCounts.categories[sub.slug] ?? 0}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </section>

      <section id="products" aria-label={`${category.name} products`} className="scroll-mt-[62px]">
        <Container className="flex gap-[23px] pb-4 pt-5 lg:pb-[16px] lg:pt-[19px]">
          <FilterSidebar
            scope={slug}
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            onApply={handleApplyFilters}
          />

          <div className="min-w-0 flex-1 pt-[5px]">
            <ProductToolbar
              onOpenFilters={() => setFiltersOpen(true)}
              title={category.name}
              subtitle={
                subCategories.length
                  ? `Everything in ${category.name}, including ${subCategories.length} sub-categor${subCategories.length === 1 ? 'y' : 'ies'}.`
                  : `All ${category.name} from our sellers.`
              }
            />

            <div className="mt-[12px]">
              {ready ? (
                <ProductGrid products={pageItems} view={view} onReset={clearFilters} />
              ) : (
                <div className="flex min-h-48 items-center justify-center text-[13px] text-muted" role="status">
                  Loading products…
                </div>
              )}
            </div>

            {ready && (
              <>
                <div className="mt-[8px]">
                  <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} />
                </div>
                {totalResults > 0 && (
                  <p className="mt-2 text-center text-[11px] text-muted" aria-live="polite">
                    Showing {rangeStart}–{rangeEnd} of {totalResults} products
                  </p>
                )}
              </>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}