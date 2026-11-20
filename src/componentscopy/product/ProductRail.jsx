import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import ProductCard from '../shop/ProductCard';

/** A titled row of product cards ("You May Also Like", "Recently Viewed"). */
export default function ProductRail({ title, products, viewAllTo }) {
  if (!products.length) return null;

  return (
    <section className="mt-14 lg:mt-20" aria-label={title}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="font-serif text-[26px] leading-none text-ink sm:text-[29px]">{title}</h2>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink hover:text-olive"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 wide:gap-[18px]">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}