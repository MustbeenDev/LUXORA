import { useState } from 'react';
import Container from '../componentscopy/common/Container';
import FilterSidebar from '../componentscopy/shop/FilterSidebar';
import Pagination from '../componentscopy/shop/Pagination';
import ProductGrid from '../componentscopy/shop/ProductGrid';
import ProductToolbar from '../componentscopy/shop/ProductToolbar';
import ShopBanner from '../componentscopy/shop/ShopBanner';
import { useShop } from '../hooks/useShop';
import { scrollToSection } from '../utils/scroll';

export default function Shop() {
  const {
    pageItems,
    view,
    currentPage,
    totalPages,
    setPage,
    totalResults,
    rangeStart,
    rangeEnd,
    applyQuickAction,
  } = useShop();
  const [filtersOpen, setFiltersOpen] = useState(false);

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
      <ShopBanner />

      <section id="products" aria-label="Products" className="scroll-mt-[62px]">
        <Container className="flex gap-[23px] pb-4 pt-5 lg:pb-[16px] lg:pt-[19px]">
          <FilterSidebar
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            onApply={handleApplyFilters}
          />

          <div className="min-w-0 flex-1 pt-[5px]">
            <ProductToolbar onOpenFilters={() => setFiltersOpen(true)} />

            <div className="mt-[12px]">
              <ProductGrid
                products={pageItems}
                view={view}
                onReset={() => applyQuickAction({ type: 'reset' })}
              />
            </div>

            <div className="mt-[8px]">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>

            {totalResults > 0 && (
              <p className="mt-2 text-center text-[11px] text-muted" aria-live="polite">
                Showing {rangeStart}–{rangeEnd} of {totalResults} products
              </p>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
