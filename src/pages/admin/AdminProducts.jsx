import { useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, ExternalLink, Package, Pencil, Plus, Search, SearchX, Trash2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import Switch from '../../componentscopy/admin/Switch';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import ImageWithFallback from '../../componentscopy/common/ImageWithFallback';
import Pagination from '../../componentscopy/shop/Pagination';
import { CATEGORY_OPTIONS } from '../../data/filterOptions';
import { useCategoryTreeVersion } from '../../data/categoryTree';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { PRODUCT_SORTS, STOCK_FILTERS, filterAdminProducts, getSku } from '../../utils/adminProducts';
import { formatPrice } from '../../utils/format';
import { getCategoryLabel, getProductPath } from '../../utils/product';
import { getOfferStatus } from '../../utils/offers';

const PAGE_SIZE = 12;
const DEFAULTS = { category: 'all', stock: 'all', sort: 'newest' };
const OFFER_STATUS_STYLES = {
  active: 'bg-olive/10 text-olive',
  upcoming: 'bg-gold/10 text-[#8A6A3D]',
  expired: 'bg-muted/10 text-muted',
  disabled: 'bg-sand text-muted',
};
const selectClasses =
  'h-10 rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none';

function Price({ product }) {
  return (
    <>
      <span className="block font-semibold text-ink">{formatPrice(product.price)}</span>
      {product.oldPrice > product.price && (
        <span className="block text-[12px] text-muted line-through">{formatPrice(product.oldPrice)}</span>
      )}
    </>
  );
}

function RowActions({ product, onDelete }) {
  const iconLink = 'inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink';
  return (
    <span className="inline-flex items-center gap-1">
      <Link to={`/admin/products/${product.id}/edit`} aria-label={`Edit ${product.name}`} className={iconLink}>
        <Pencil className="h-4 w-4" />
      </Link>
      <a href={getProductPath(product)} target="_blank" rel="noreferrer" aria-label={`View ${product.name} in store`} className={iconLink}>
        <ExternalLink className="h-4 w-4" />
      </a>
      <button type="button" onClick={() => onDelete(product)} aria-label={`Delete ${product.name}`} className={iconLink}>
        <Trash2 className="h-4 w-4" />
      </button>
    </span>
  );
}

/** Route: /admin/products  (filters in the URL: ?q=oak&category=bedroom&stock=out-of-stock&sort=price-low&page=2) */
export default function AdminProducts() {
  const { products, updateProduct, deleteProduct } = useShop();
  const location = useLocation();
  const { searchParams, updateParams, clearParams } = useUrlFilters(DEFAULTS);
  const [deleting, setDeleting] = useState(null); // product waiting for "Delete product?" to be confirmed
  const [busyIds, setBusyIds] = useState(() => new Set()); // products being saved on the server
  // { type: 'success' | 'error', text }
  const [notice, setNotice] = useState(() => (location.state?.flash ? { type: 'success', text: location.state.flash } : null));

  const read = (key, options) => {
    const value = searchParams.get(key);
    return options.some((option) => option.value === value) ? value : DEFAULTS[key];
  };
  const query = searchParams.get('q') ?? '';
  const treeVersion = useCategoryTreeVersion(); // re-render when categories load or change
  const category = read('category', CATEGORY_OPTIONS);
  const stock = read('stock', STOCK_FILTERS);
  const sort = read('sort', PRODUCT_SORTS);

  const filtered = useMemo(
    () => filterAdminProducts(products, { query, category, stock, sort, treeVersion }),
    [products, query, category, stock, sort, treeVersion],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const outOfStock = products.filter((product) => !product.inStock).length;

  /** Runs a server change for one product, showing a message when it's done or why it failed. */
  const runForProduct = async (product, action, successText, failText) => {
    setBusyIds((prev) => new Set(prev).add(product.id));
    try {
      await action();
      setNotice({ type: 'success', text: successText });
    } catch (error) {
      setNotice({ type: 'error', text: `${failText} ${error.message}` });
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
    }
  };

  const toggleStock = (product, inStock) =>
    runForProduct(
      product,
      () => updateProduct(product.id, { inStock }),
      `“${product.name}” is now ${inStock ? 'in stock' : 'out of stock'}.`,
      `“${product.name}” couldn’t be updated.`,
    );

  const confirmDelete = () => {
    const product = deleting;
    setDeleting(null);
    runForProduct(product, () => deleteProduct(product.id), `“${product.name}” was deleted.`, `“${product.name}” couldn’t be deleted.`);
  };

  return (
    <>
      <title>{`Products | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Products"
        description={`${products.length} products · ${outOfStock} out of stock`}
        actions={
          <Link to="/admin/products/new" className={adminButton.primary}>
            <Plus className="h-4 w-4" />
            Add product
          </Link>
        }
      />

      {notice && (
        <p
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`mb-5 flex items-center gap-2 rounded-md border px-4 py-3 text-[13px] text-ink ${
            notice.type === 'error' ? 'border-gold/40 bg-gold/10' : 'border-olive/30 bg-olive/10'
          }`}
        >
          {notice.type === 'error' ? (
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          ) : (
            <CircleCheck className="h-4 w-4 shrink-0 text-olive" />
          )}
          {notice.text}
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-card hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      <Panel bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => updateParams({ q: event.target.value })}
              placeholder="Search name or SKU"
              aria-label="Search products"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex">
            <select aria-label="Category" value={category} onChange={(event) => updateParams({ category: event.target.value })} className={selectClasses}>
              <option value="all">All categories</option>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {`${'\u00A0\u00A0\u00A0'.repeat(option.depth || 0)}${option.depth ? '↳ ' : ''}${option.label}`}
                </option>
              ))}
            </select>
            <select aria-label="Stock" value={stock} onChange={(event) => updateParams({ stock: event.target.value })} className={selectClasses}>
              {STOCK_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select aria-label="Sort" value={sort} onChange={(event) => updateParams({ sort: event.target.value })} className={selectClasses}>
              {PRODUCT_SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visible.length === 0 ? (
          products.length === 0 ? (
            <EmptyState icon={Package} title="No products yet" text="Add your first product to start selling.">
              <Link to="/admin/products/new" className={adminButton.primary}>
                <Plus className="h-4 w-4" />
                Add product
              </Link>
            </EmptyState>
          ) : (
            <EmptyState icon={SearchX} title="No matching products" text="Try another search or filter.">
              <button type="button" onClick={clearParams} className={adminButton.secondary}>
                Clear filters
              </button>
            </EmptyState>
          )
        ) : (
          <>
            {/* Table — tablets and up */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-page/60 text-[12px] uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Product</th>
                    <th scope="col" className="px-3 py-3 font-medium">Category</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Price</th>
                    <th scope="col" className="px-3 py-3 font-medium">In stock</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((product) => (
                    <tr key={product.id} className="hover:bg-page/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ImageWithFallback
                            src={product.image}
                            alt=""
                            showLabel={false}
                            className="h-12 w-16 shrink-0 rounded-md border border-line"
                          />
                          <div className="min-w-0">
                            <Link to={`/admin/products/${product.id}/edit`} className="block truncate font-semibold text-ink hover:text-olive">
                              {product.name}
                            </Link>
                            <span className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                              {getSku(product)}
                              {product.offer?.enabled && (() => {
                                const status = getOfferStatus(product.offer);
                                return (
                                  <span className={`rounded-full px-2 py-px text-[11px] font-medium capitalize ${OFFER_STATUS_STYLES[status]}`}>
                                    {product.offer.title || 'Limited-Time Offer'} · {status}
                                  </span>
                                );
                              })()}
                              {product.badge && (
                                <span className="rounded-full bg-sand px-2 py-px text-[11px] font-medium capitalize text-ink">
                                  {product.badge}
                                </span>
                              )}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-ink">{getCategoryLabel(product.category)}</td>
                      <td className="px-3 py-3 text-right">
                        <Price product={product} />
                      </td>
                      <td className="px-3 py-3">
                        <Switch
                          checked={product.inStock}
                          label={`${product.name} in stock`}
                          disabled={busyIds.has(product.id)}
                          onChange={(value) => toggleStock(product, value)}
                        />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <RowActions product={product} onDelete={setDeleting} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cards — phones */}
            <ul className="divide-y divide-line md:hidden">
              {visible.map((product) => (
                <li key={product.id} className="flex gap-3 px-4 py-4">
                  <ImageWithFallback
                    src={product.image}
                    alt=""
                    showLabel={false}
                    className="h-16 w-20 shrink-0 rounded-md border border-line"
                  />
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/products/${product.id}/edit`} className="block truncate text-[14px] font-semibold text-ink">
                      {product.name}
                    </Link>
                    <p className="text-[12px] text-muted">
                      {getCategoryLabel(product.category)} · {getSku(product)}
                    </p>
                    {product.offer?.enabled && (
                      <p className={`mt-1 w-fit rounded-full px-2 py-px text-[11px] font-medium capitalize ${OFFER_STATUS_STYLES[getOfferStatus(product.offer)]}`}>
                        {product.offer.title || 'Limited-Time Offer'} · {getOfferStatus(product.offer)}
                      </p>
                    )}
                    <div className="mt-1 text-[13px]">
                      <Price product={product} />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-[12.5px] text-muted">
                        <Switch
                          checked={product.inStock}
                          label={`${product.name} in stock`}
                          disabled={busyIds.has(product.id)}
                          onChange={(value) => toggleStock(product, value)}
                        />
                        {product.inStock ? 'In stock' : 'Out of stock'}
                      </span>
                      <RowActions product={product} onDelete={setDeleting} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-col items-center gap-3 border-t border-line px-5 py-4 sm:flex-row sm:justify-between">
              <p className="text-[12.5px] text-muted" role="status">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={(next) => updateParams({ page: String(next) })} />
            </div>
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.name}”?`}
        confirmLabel="Delete product"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      >
        It will be removed from the shop straight away. Past orders keep their details.
      </ConfirmDialog>
    </>
  );
}