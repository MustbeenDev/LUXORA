import { useState } from 'react';
import { ArrowRight, ChevronUp, Funnel, RotateCcw, X } from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  CATEGORY_OPTIONS,
  COLOR_OPTIONS,
  MATERIAL_OPTIONS,
} from '../../data/filterOptions';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { useShop } from '../../hooks/useShop';
import ColorSwatches from './ColorSwatches';
import FilterCheckboxList from './FilterCheckboxList';
import FilterSection from './FilterSection';
import PriceRangeSlider from './PriceRangeSlider';

/**
 * Product filters. Static sidebar on desktop (≥1024px), slide-in drawer below that.
 * Filters apply instantly; "Apply Filters" closes the drawer and jumps to the results.
 */
export default function FilterSidebar({ open, onClose, onApply }) {
  const {
    filters,
    facetCounts,
    toggleFilter,
    setPriceRange,
    clearFilters,
    activeFilterCount,
    totalResults,
  } = useShop();
  const [panelOpen, setPanelOpen] = useState(true);

  useLockBodyScroll(open);

  return (
    <>
      {/* Mobile overlay */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-ink/45 transition-opacity duration-300 lg:hidden ${
          open ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      />

      <aside
        id="product-filters"
        aria-label="Product filters"
        className={`fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[86vw] flex-col overflow-y-auto bg-page shadow-2xl transition-transform duration-300 lg:static lg:z-auto lg:w-[236px] lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:self-start lg:overflow-visible lg:rounded-lg lg:border lg:border-line lg:bg-card/45 lg:shadow-[0_1px_3px_rgba(36,35,31,0.05)] ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-4 py-[10px]">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold leading-5 text-ink">
            <Funnel className="h-4 w-4" strokeWidth={2} />
            Filter Products
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-sand lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPanelOpen((value) => !value)}
            aria-expanded={panelOpen}
            aria-controls="filter-panel-body"
            aria-label={panelOpen ? 'Collapse filters' : 'Expand filters'}
            className="hidden h-5 w-5 items-center justify-center rounded-full text-ink hover:bg-sand lg:flex"
          >
            <ChevronUp
              className={`h-4 w-4 transition-transform duration-300 ${panelOpen ? '' : 'rotate-180'}`}
              strokeWidth={2}
            />
          </button>
        </div>

        <div
          id="filter-panel-body"
          inert={!panelOpen}
          className={`grid flex-1 transition-[grid-template-rows] duration-300 ${
            panelOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          }`}
        >
          <div className="overflow-hidden">
            <div className="pt-0.5">
              <FilterSection title="Categories">
                <FilterCheckboxList
                  name="category"
                  options={CATEGORY_OPTIONS}
                  selected={filters.categories}
                  counts={facetCounts.categories}
                  onToggle={(value) => toggleFilter('categories', value)}
                />
              </FilterSection>

              <FilterSection title="Price Range" toggleIcon="chevron">
                <PriceRangeSlider value={filters.price} onChange={setPriceRange} />
              </FilterSection>

              <FilterSection title="Material">
                <FilterCheckboxList
                  name="material"
                  compact
                  options={MATERIAL_OPTIONS}
                  selected={filters.materials}
                  counts={facetCounts.materials}
                  onToggle={(value) => toggleFilter('materials', value)}
                />
              </FilterSection>

              <FilterSection title="Color" toggleIcon="chevron">
                <ColorSwatches
                  options={COLOR_OPTIONS}
                  selected={filters.colors}
                  counts={facetCounts.colors}
                  onToggle={(value) => toggleFilter('colors', value)}
                />
              </FilterSection>

              <FilterSection title="Availability">
                <FilterCheckboxList
                  name="availability"
                  compact
                  options={AVAILABILITY_OPTIONS}
                  selected={filters.availability}
                  counts={facetCounts.availability}
                  onToggle={(value) => toggleFilter('availability', value)}
                />
              </FilterSection>

              <div className="sticky bottom-0 space-y-2 bg-page px-4 pb-3 pt-2 lg:static lg:bg-transparent">
                <button
                  type="button"
                  onClick={onApply}
                  className="flex h-[27px] w-full items-center justify-center gap-1.5 rounded-md bg-ink text-[12px] font-semibold text-white hover:bg-olive max-lg:h-10 max-lg:text-[13px]"
                >
                  <span className="lg:hidden">Show {totalResults} Products</span>
                  <span className="hidden lg:inline">Apply Filters</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="flex w-full items-center justify-center gap-1.5 py-1 text-[11.5px] font-medium text-muted hover:text-ink"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Clear all filters ({activeFilterCount})
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
