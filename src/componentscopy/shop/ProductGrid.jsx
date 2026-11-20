import { SearchX } from 'lucide-react';
import ProductCard from './ProductCard';

function EmptyState({ onReset }) {
  return (
    <div className="flex flex-col items-center rounded-md border border-dashed border-line bg-card/60 px-6 py-16 text-center">
      <SearchX className="mb-3 h-9 w-9 text-muted/60" strokeWidth={1.4} />
      <h3 className="font-serif text-[22px] text-ink">No products found</h3>
      <p className="mt-1 max-w-sm text-[13px] text-muted">
        Try removing a filter, widening the price range or searching for something else.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 h-9 rounded-md bg-ink px-5 text-[12.5px] font-semibold text-white hover:bg-olive"
      >
        Reset filters & search
      </button>
    </div>
  );
}

/**
 * Grid: 1 col → 2 cols (≥480px) → 3 cols (≥1024px) → 4 cols (≥1360px `wide`, as in the reference).
 */
export default function ProductGrid({ products, view, onReset }) {
  if (!products.length) return <EmptyState onReset={onReset} />;

  if (view === 'list') {
    return (
      <div className="flex flex-col gap-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} layout="list" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 lg:grid-cols-3 wide:grid-cols-4 wide:gap-x-[18px] wide:gap-y-[15px]">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
