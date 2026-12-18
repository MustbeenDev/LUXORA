import { useEffect, useState } from 'react';
import { Info, LoaderCircle, Package, Search, Store, X } from 'lucide-react';
import { useApiData } from '../../hooks/useApiData';
import { adminCategories, formatMoney } from '../../services/marketplaceApi';

const inputClass =
  'h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

function ProductRow({ product }) {
  return (
    <li className="flex items-center gap-3 px-5 py-2.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-sand">
        {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : <Package className="h-4 w-4 text-muted" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium text-ink">{product.name}</span>
        <span className="block text-[12px] text-muted">
          #{product.id} · {formatMoney(product.price)} · stock {product.stockQuantity ?? 0}
        </span>
        {product.inSubCategory && (
          <span className="block truncate text-[11.5px] text-olive">in sub-category: {product.categoryName}</span>
        )}
      </span>
      <span className="max-w-[45%] shrink-0 text-right text-[11.5px] text-muted">
        {product.chosenBy ? (
          <span className="inline-flex items-center gap-1">
            <Store className="h-3.5 w-3.5 shrink-0 text-olive" />
            <span className="truncate">Chosen by <span className="font-semibold text-ink">{product.chosenBy}</span></span>
          </span>
        ) : (
          'No store selling it yet'
        )}
      </span>
    </li>
  );
}

/**
 * Side panel for one category: the catalog products in it (read-only).
 * Which category a product is in is chosen by the Store Owner selling it;
 * LUXORA admin manages the list of categories, not which products are in them.
 */
export default function CategoryProductsDrawer({ category, onClose }) {
  const { data, loading, error } = useApiData(() => adminCategories.products(category.id), category.id);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const products = data?.products || [];
  const term = search.trim().toLowerCase();
  const visible = products.filter((product) => !term || product.name.toLowerCase().includes(term) || String(product.id) === term);
  const usable = category.status === 'active' && category.approvalStatus === 'approved';

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`${category.name} products`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/30" />
      <aside className="relative flex h-full w-full max-w-xl flex-col bg-card shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-line p-5">
          <div className="min-w-0">
            {category.level > 1 && <p className="truncate text-[11.5px] uppercase tracking-[0.06em] text-muted">{category.path}</p>}
            <h2 className="truncate font-serif text-2xl text-ink">{category.name}</h2>
            <p className="mt-1 text-[12.5px] text-muted">
              /{category.slug} · {products.length} catalog product{products.length === 1 ? '' : 's'}
              {!usable && <span className="ml-1 text-amber-700">· {category.status !== 'active' ? 'inactive' : category.approvalStatus}</span>}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close panel" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-2 border-b border-line p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product name or #id" className={`${inputClass} pl-9`} aria-label="Search products" />
          </div>
          {error && <p className="rounded-md bg-red-50 p-2.5 text-[13px] text-red-700">{error}</p>}
          {data?.subCategories?.length > 0 && (
            <p className="text-[12px] text-muted">
              Includes products from its sub-categories:{' '}
              <span className="text-ink">{data.subCategories.map((item) => item.name).join(', ')}</span>
            </p>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading && !data ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
              <LoaderCircle className="h-5 w-5 animate-spin" /> Loading products…
            </div>
          ) : !visible.length ? (
            <p className="px-5 py-12 text-center text-[13.5px] text-muted">
              {term ? 'No products in this category match your search.' : 'No catalog products in this category yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {visible.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </ul>
          )}

          {data?.supplierProducts?.length > 0 && (
            <div className="border-t border-line p-5">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Supplier products using this category</h3>
              <ul className="mt-2 space-y-1 text-[13px]">
                {data.supplierProducts.map((product) => (
                  <li key={product.id} className="flex justify-between gap-2">
                    <span className="truncate text-ink">{product.name} <span className="text-muted">· {product.supplierName}</span></span>
                    <span className="shrink-0 capitalize text-muted">{product.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <footer className="border-t border-line bg-page/60 p-4">
          <p className="flex items-start gap-2 text-[12px] text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Store Owners choose the category of the products they sell. When several stores sell the same product, the first store’s choice is used.
          </p>
        </footer>
      </aside>
    </div>
  );
}