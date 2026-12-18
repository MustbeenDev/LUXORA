import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Check, ClipboardCheck, Link2, LoaderCircle, Package, RefreshCw, Search, X } from 'lucide-react';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { COLOR_OPTIONS, MATERIAL_OPTIONS } from '../../data/filterOptions';
import { useShop } from '../../hooks/useShop';
import { api } from '../../services/api';
import { adminSupplierProducts, formatDay, formatMoney, statusLabel } from '../../services/marketplaceApi';

const TABS = ['all', 'pending', 'approved', 'rejected', 'inactive'];
const BADGE = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-green-50 text-green-700',
  rejected: 'bg-red-50 text-red-700',
  inactive: 'bg-stone-100 text-stone-600',
};
const inputClass =
  'h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

function ReviewPanel({ product, onDone, onCancel }) {
  const { products: catalog } = useShop();
  const [mode, setMode] = useState(product.catalogProduct ? 'keep' : 'link');
  const [catalogId, setCatalogId] = useState('');
  const [catalogSearch, setCatalogSearch] = useState(product.name.split(/\s+/)[0] || '');
  const [price, setPrice] = useState('');
  const [color, setColor] = useState(COLOR_OPTIONS[0].value);
  const [materials, setMaterials] = useState([]);
  const [image, setImage] = useState(product.images?.[0] || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const matches = useMemo(() => {
    const term = catalogSearch.trim().toLowerCase();
    return (catalog || []).filter((item) => !term || item.name.toLowerCase().includes(term)).slice(0, 30);
  }, [catalog, catalogSearch]);

  const approve = async () => {
    setError('');
    const payload = { decision: 'approve', note: note.trim() };
    if (mode === 'link') {
      if (!catalogId) return setError('Choose the catalog product to link to.');
      payload.catalogProductId = Number(catalogId);
    }
    if (mode === 'create') {
      if (!(Number(price) > 0)) return setError('Enter the retail price for the new catalog product.');
      if (!materials.length) return setError('Choose at least one material.');
      if (!image.trim()) return setError('Enter an image path for the catalog product.');
      payload.createCatalogProduct = { price: Number(price), color, materials, finishes: [color], image: image.trim() };
    }
    setBusy(true);
    try {
      const result = await adminSupplierProducts.review(product.id, payload);
      onDone(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!note.trim()) return setError('Enter a note so the supplier knows what to change.');
    setBusy(true);
    try {
      const result = await adminSupplierProducts.review(product.id, { decision: 'reject', note: note.trim() });
      onDone(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 border-t border-line bg-page/50 p-4">
      <fieldset>
        <legend className="text-[12.5px] font-semibold text-ink">Catalog link</legend>
        <p className="text-[12px] text-muted">
          Store Owners can only buy supplier products that are linked to the main catalog. Link to an existing product to avoid duplicates.
        </p>
        <div className="mt-2 flex flex-wrap gap-2 text-[13px]">
          {product.catalogProduct && (
            <label className="flex items-center gap-2 rounded-md border border-line bg-card px-3 py-2">
              <input type="radio" checked={mode === 'keep'} onChange={() => setMode('keep')} /> Keep “{product.catalogProduct.name}”
            </label>
          )}
          <label className="flex items-center gap-2 rounded-md border border-line bg-card px-3 py-2">
            <input type="radio" checked={mode === 'link'} onChange={() => setMode('link')} /> Link to existing product
          </label>
          <label className="flex items-center gap-2 rounded-md border border-line bg-card px-3 py-2">
            <input type="radio" checked={mode === 'create'} onChange={() => setMode('create')} /> Create new catalog product
          </label>
          <label className="flex items-center gap-2 rounded-md border border-line bg-card px-3 py-2">
            <input type="radio" checked={mode === 'none'} onChange={() => setMode('none')} /> Approve without link
          </label>
        </div>
      </fieldset>

      {mode === 'link' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={catalogSearch} onChange={(e) => setCatalogSearch(e.target.value)} className={inputClass} placeholder="Search catalog…" aria-label="Search catalog products" />
          <select value={catalogId} onChange={(e) => setCatalogId(e.target.value)} className={inputClass} aria-label="Catalog product">
            <option value="">Choose a catalog product…</option>
            {matches.map((item) => (
              <option key={item.id} value={item.id}>
                #{item.id} · {item.name} ({formatMoney(item.price)})
              </option>
            ))}
          </select>
        </div>
      )}

      {mode === 'create' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[12.5px] font-medium text-ink">
            Retail price
            <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className={`${inputClass} mt-1`} placeholder={String(Math.round(product.unitPrice * 1.6))} />
          </label>
          <label className="text-[12.5px] font-medium text-ink">
            Colour
            <select value={color} onChange={(e) => setColor(e.target.value)} className={`${inputClass} mt-1`}>
              {COLOR_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="text-[12.5px] font-medium text-ink sm:col-span-2">
            Image path
            <input value={image} onChange={(e) => setImage(e.target.value)} className={`${inputClass} mt-1`} placeholder="/images/product-25.jpg" />
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <span className="text-[12.5px] font-medium text-ink">Materials</span>
            <div className="mt-1 flex flex-wrap gap-2">
              {MATERIAL_OPTIONS.map((option) => (
                <label key={option.value} className="flex items-center gap-1.5 rounded-md border border-line bg-card px-2.5 py-1.5 text-[12.5px]">
                  <input
                    type="checkbox"
                    checked={materials.includes(option.value)}
                    onChange={(e) => setMaterials((list) => (e.target.checked ? [...list, option.value] : list.filter((m) => m !== option.value)))}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>
          <p className="text-[12px] text-muted sm:col-span-2 lg:col-span-4">
            The new catalog product starts with 0 platform stock; Store Owners list it with their own stock and price.
          </p>
        </div>
      )}

      <label className="block text-[12.5px] font-medium text-ink">
        Note to supplier <span className="font-normal text-muted">(required to reject)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className={`${inputClass} mt-1`} />
      </label>

      {error && <p className="text-[12.5px] text-red-700">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={approve} className="inline-flex h-10 items-center gap-2 rounded-md bg-green-700 px-4 text-[13px] font-semibold text-white hover:bg-green-800 disabled:opacity-50">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Approve
        </button>
        {product.status !== 'rejected' && (
          <button type="button" disabled={busy} onClick={reject} className="inline-flex h-10 items-center gap-2 rounded-md border border-red-200 px-4 text-[13px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
            <X className="h-4 w-4" /> Reject
          </button>
        )}
        <button type="button" onClick={onCancel} className={adminButton.secondary}>Cancel</button>
      </div>
    </div>
  );
}

/** Route: /admin/supplier-products */
export default function AdminSupplierProducts() {
  const [products, setProducts] = useState([]);
  const [counts, setCounts] = useState({});
  const [suppliers, setSuppliers] = useState([]);
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState(searchParams.get('supplier') ? 'all' : 'pending');
  const [supplier, setSupplier] = useState(searchParams.get('supplier') || 'all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reviewing, setReviewing] = useState('');

  useEffect(() => {
    api.get('/admin/suppliers').then((data) => setSuppliers(data.suppliers || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminSupplierProducts.list({ status, supplier, search: search.trim(), page });
      setProducts(data.products || []);
      setCounts(data.counts || {});
      setPagination(data.pagination || { totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, supplier, search, page]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <>
      <title>Supplier Products | LUXORA Admin</title>
      <AdminPageHeader
        title="Supplier Products"
        description="Review what suppliers offer, link it to the main catalog, and approve it for Store Owners to buy."
        actions={
          <button type="button" onClick={load} disabled={loading} className={adminButton.secondary}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      {notice && <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</div>}
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <Panel bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <div className="flex flex-wrap gap-2">
            {TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => { setStatus(tab); setPage(1); }}
                className={`rounded-md px-3 py-2 text-xs font-semibold capitalize transition ${status === tab ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink'}`}
              >
                {tab}
                <span className="ml-2 opacity-70">{tab === 'all' ? counts.total || 0 : counts[tab] || 0}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name or SKU…" className={`${inputClass} pl-9`} aria-label="Search supplier products" />
            </div>
            <select value={supplier} onChange={(e) => { setSupplier(e.target.value); setPage(1); }} className={`${inputClass} sm:w-56`} aria-label="Supplier">
              <option value="all">All suppliers</option>
              {suppliers.map((item) => <option key={item.id} value={item.id}>{item.companyName || item.name}</option>)}
            </select>
          </div>
        </div>

        {loading && !products.length ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted"><LoaderCircle className="h-5 w-5 animate-spin" /> Loading…</div>
        ) : !products.length ? (
          <EmptyState icon={ClipboardCheck} title="Nothing here" text={status === 'pending' ? 'No supplier products are waiting for review.' : 'No products match these filters.'} />
        ) : (
          <ul className="divide-y divide-line">
            {products.map((product) => (
              <li key={product.id}>
                <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-sand">
                      {product.images?.[0] ? <img src={product.images[0]} alt="" className="h-full w-full object-cover" /> : <Package className="h-6 w-6 text-muted" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{product.name}</p>
                      <p className="text-[12.5px] text-muted">
                        SKU {product.sku} · {product.supplier?.companyName || product.supplier?.name || 'Supplier'} · submitted {formatDay(product.createdAt)}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-3 text-[12.5px] text-muted">
                        <span>Category: {product.categoryName} {product.categoryStatus !== 'active' && <em className="text-amber-700">({product.categoryStatus})</em>}</span>
                        <span>Supply price {formatMoney(product.unitPrice)}</span>
                        <span>Available {product.availableQuantity} (min {product.minOrderQuantity})</span>
                      </p>
                      <p className="mt-1 text-[12.5px]">
                        {product.catalogProduct ? (
                          <span className="inline-flex items-center gap-1 text-olive"><Link2 className="h-3.5 w-3.5" /> Linked to #{product.catalogProduct.id} {product.catalogProduct.name}</span>
                        ) : (
                          <span className="text-amber-700">Not linked to the catalog</span>
                        )}
                        {product.reviewNote && <span className="ml-2 text-muted">Note: {product.reviewNote}</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium capitalize ${BADGE[product.status]}`}>{statusLabel(product.status)}</span>
                    {(product.status === 'pending' || product.status === 'rejected' || !product.catalogProduct) && (
                      <button type="button" onClick={() => setReviewing(reviewing === product.id ? '' : product.id)} className={adminButton.secondary}>
                        {product.status === 'approved' ? 'Link to catalog' : 'Review'}
                      </button>
                    )}
                  </div>
                </div>
                {reviewing === product.id && (
                  <ReviewPanel
                    product={product}
                    onCancel={() => setReviewing('')}
                    onDone={async (message) => {
                      setReviewing('');
                      setNotice(message);
                      await load();
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-line p-4 text-[12.5px] text-muted">
            <span>Page {page} of {pagination.totalPages} · {pagination.total} products</span>
            <span className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={adminButton.secondary}>Previous</button>
              <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className={adminButton.secondary}>Next</button>
            </span>
          </div>
        )}
      </Panel>
    </>
  );
}
