import { ChevronDown, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { SORT_OPTIONS } from '../../data/filterOptions';
import { useShop } from '../../hooks/useShop';

function ViewToggle({ view, onChange }) {
  const buttons = [
    { value: 'grid', label: 'Grid view', Icon: LayoutGrid },
    { value: 'list', label: 'List view', Icon: List },
  ];

  return (
    <div className="flex items-center gap-[7px]" role="group" aria-label="Product layout">
      {buttons.map(({ value, label, Icon }) => {
        const active = view === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-label={label}
            aria-pressed={active}
            className={`flex h-[29px] w-[30px] items-center justify-center rounded-md ${
              active ? 'bg-ink text-white' : 'bg-sand/70 text-ink hover:bg-sand'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={active ? 2.4 : 1.9} fill={active && value === 'grid' ? 'currentColor' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}

/** `title` / `subtitle` replace "Our Products" and its line (e.g. on a category page). */
export default function ProductToolbar({ onOpenFilters, title = 'Our Products', subtitle = 'Premium furniture collection for your modern home.' }) {
  const { sortBy, setSortBy, view, setView, activeFilterCount, searchQuery, totalResults } =
    useShop();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="font-serif text-[27px] leading-none text-ink sm:text-[29px] sm:leading-[30px]">
          {title}
        </h2>
        <p className="mt-[3px] text-[11.5px] leading-4 text-ink/85 sm:text-[11px]">
          {searchQuery ? (
            <>
              {totalResults} result{totalResults === 1 ? '' : 's'} for “
              <span className="font-semibold">{searchQuery}</span>”
            </>
          ) : (
            subtitle
          )}
        </p>
      </div>

      <div className="flex items-center gap-3 sm:pt-[3px]">
        {/* Mobile / tablet filter trigger */}
        <button
          type="button"
          onClick={onOpenFilters}
          aria-controls="product-filters"
          className="flex h-[30px] items-center gap-2 rounded-md border border-line bg-card px-3 text-[12.5px] font-medium text-ink hover:border-ink lg:hidden"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
          {activeFilterCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-olive px-1 text-[10px] font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div className="ml-auto flex items-center gap-[9px] sm:ml-0">
          <label
            htmlFor="sort-by"
            className="relative hidden pb-[3px] text-[12px] font-semibold text-ink after:absolute after:bottom-[-5px] after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-gold sm:block"
          >
            Sort by:
          </label>
          <div className="relative">
            <select
              id="sort-by"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="h-[29px] w-[150px] cursor-pointer appearance-none rounded-md border border-line bg-card pl-2.5 pr-8 text-[11.5px] text-ink hover:border-muted/50 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 sm:w-[164px]"
              aria-label="Sort products"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink"
              strokeWidth={2}
            />
          </div>
        </div>

        <div className="sm:ml-[11px]">
          <ViewToggle view={view} onChange={setView} />
        </div>
      </div>
    </div>
  );
}