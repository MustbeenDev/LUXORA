import { Fragment } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { getCategoryPath } from '../../data/categoryTree';
import { getCategoryLabel } from '../../utils/product';

const Separator = () => <ChevronRight className="h-3 w-3 shrink-0 text-muted/60" aria-hidden="true" />;

/** Home › Shop › Category › Sub-category › Product — each category opens its own page. */
export default function ProductBreadcrumb({ product }) {
  const path = getCategoryPath(product.category);

  return (
    <nav aria-label="Breadcrumb" className="py-4 lg:py-5">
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
        <Separator />
        {path.length ? (
          path.map((category) => (
            <Fragment key={category.slug}>
              <li>
                <Link to={`/category/${category.slug}`} className="hover:text-ink">
                  {category.name}
                </Link>
              </li>
              <Separator />
            </Fragment>
          ))
        ) : (
          <>
            {/* A category that is switched off has no page: show its name only. */}
            <li>{getCategoryLabel(product.category)}</li>
            <Separator />
          </>
        )}
        <li aria-current="page" className="font-medium text-ink">
          {product.name}
        </li>
      </ol>
    </nav>
  );
}