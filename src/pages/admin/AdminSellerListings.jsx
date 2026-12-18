import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Tags,
  X,
} from 'lucide-react';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { useApiData } from '../../hooks/useApiData';
import { API_BASE_URL } from '../../services/api';
import { fetchPublicCategories } from '../../services/marketplaceApi';

// Same base address as the rest of the site (works with VITE_API_URL in production).
const API = `${API_BASE_URL}/admin/seller-listings`;

const FILTERS = [
  { value: 'all', label: 'All listings' },
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'inactive', label: 'Inactive' },
];

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700',
  active: 'bg-green-50 text-green-700',
  rejected: 'bg-red-50 text-red-700',
  inactive: 'bg-stone-100 text-stone-600',
};

function money(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value) || 0);
}

function date(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString();
}

function getProductName(listing) {
  return listing.product?.name || 'Product unavailable';
}

function getSellerName(listing) {
  return listing.sellerName || listing.seller?.email || 'Unknown seller';
}

function categoryName(categories, slug) {
  if (!slug) return 'No category';
  return (
    categories.find((category) => category.slug === slug)?.name ||
    String(slug).replaceAll('-', ' ')
  );
}

/**
 * Read-only: which category the product is in and who chose it. Store Owners choose
 * the category of the products they sell; admin cannot change it.
 */
function ListingCategory({ listing, categories }) {
  const current = listing.product?.category || '';
  const suggested = listing.suggestedCategory || '';
  const pending = listing.status === 'pending';
  const willMove = pending && !listing.categoryLocked && suggested && suggested !== current;

  let note;
  if (listing.categoryLocked) {
    note = (
      <>Chosen by <span className="font-semibold text-ink">{listing.categoryChosenBy || 'another store'}</span>, the first store selling this product. This store&apos;s choice is not used.</>
    );
  } else if (willMove) {
    note = (
      <>Seller chose <span className="font-semibold text-ink">{categoryName(categories, suggested)}</span>. The product moves there when you approve.</>
    );
  } else if (listing.categoryChosenBy) {
    note = <>Chosen by <span className="font-semibold text-ink">{listing.categoryChosenBy}</span>.</>;
  } else {
    note = pending ? 'Seller keeps the current category.' : 'Chosen by the seller.';
  }

  return (
    <div className="mt-3 max-w-md rounded-md border border-line bg-sand/40 px-3 py-2.5 text-xs">
      <p className="flex items-center gap-1.5 font-semibold text-ink">
        <Tags className="h-3.5 w-3.5 text-olive" />
        Category: {categoryName(categories, current)}
      </p>
      <p className="mt-1 text-[11.5px] text-muted">{note}</p>
    </div>
  );
}

export default function AdminSellerListings() {
  const [listings, setListings] = useState([]);
  const [counts, setCounts] = useState({});
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0,
  });
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState(null);
  const [notice, setNotice] = useState('');

  const { data: categoryData } = useApiData(fetchPublicCategories, 'categories');
  const categories = Array.isArray(categoryData?.categories) ? categoryData.categories : [];

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '25',
      });

      if (status !== 'all') params.set('status', status);
      if (search.trim()) params.set('search', search.trim());

      const response = await fetch(`${API}?${params}`, {
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || data?.message || 'Could not load seller listings.');
      }

      setListings(data.listings || []);
      setCounts(data.counts || {});
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  async function send(id, path, body, failText) {
    setActionId(id);
    setNotice('');
    setError('');

    try {
      const response = await fetch(`${API}/${id}/${path}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || data?.message || failText);
      }

      setNotice(data.message || 'Listing updated successfully.');
      await loadListings();
    } catch (err) {
      setError(err.message || failText);
    } finally {
      setActionId(null);
    }
  }

  async function updateStatus(listing, nextStatus) {
    const labels = {
      active: 'approve',
      rejected: 'reject',
      inactive: 'deactivate',
    };

    const suggested = listing.suggestedCategory;
    const moving =
      nextStatus === 'active' && !listing.categoryLocked && suggested && suggested !== listing.product?.category;

    const question = moving
      ? `Approve this listing?\n\n“${getProductName(listing)}” moves to “${categoryName(categories, suggested)}”, the category the seller chose.`
      : `Are you sure you want to ${labels[nextStatus]} this listing?`;

    if (!window.confirm(question)) return;

    await send(listing._id, 'status', { status: nextStatus }, 'Could not update listing.');
  }

  const statCards = [
    { label: 'Total listings', value: counts.total || 0, icon: Package },
    { label: 'Pending review', value: counts.pending || 0, icon: Clock },
    { label: 'Active', value: counts.active || 0, icon: Check },
    { label: 'Rejected', value: counts.rejected || 0, icon: X },
  ];

  return (
    <div className="space-y-6">
      <title>Seller Listings | LUXORA Admin</title>

      <AdminPageHeader
        title="Seller Listings"
        description="Review listings submitted by store owners. Store Owners choose the category of the products they sell."
        actions={
          <button
            type="button"
            onClick={loadListings}
            disabled={loading}
            className={adminButton.secondary}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <Panel key={label} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">{label}</span>
              <Icon className="h-5 w-5 text-olive" />
            </div>
            <p className="mt-3 text-2xl font-semibold text-ink">{value}</p>
          </Panel>
        ))}
      </div>

      {notice && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={loadListings} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      <Panel className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line p-4">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter.value}
                onClick={() => {
                  setStatus(filter.value);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition ${
                  status === filter.value
                    ? 'bg-ink text-white'
                    : 'border border-line text-muted hover:text-ink'
                }`}
              >
                {filter.label}
                <span className="ml-2 opacity-70">
                  {filter.value === 'all'
                    ? counts.total || 0
                    : counts[filter.value] || 0}
                </span>
              </button>
            ))}
          </div>

          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search seller, product or SKU..."
              className="h-11 w-full rounded-md border border-line bg-card pl-10 pr-3 text-sm outline-none focus:border-olive"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted">
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Loading seller listings...
          </div>
        ) : listings.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Store}
              title="No seller listings found"
              text="There are no listings matching your current filters."
            />
          </div>
        ) : (
          <>
            <div className="divide-y divide-line">
              {listings.map((listing) => {
                const busy = actionId === listing._id;

                return (
                  <div
                    key={listing._id}
                    className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-sand">
                        {listing.product?.image ? (
                          <img
                            src={listing.product.image}
                            alt={getProductName(listing)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-6 w-6 text-muted" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-semibold text-ink">
                          {getProductName(listing)}
                        </h3>

                        <p className="mt-1 text-sm text-muted">
                          <Store className="mr-1 inline h-3.5 w-3.5" />
                          {getSellerName(listing)}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                          <span>SKU: {listing.sellerSKU || '—'}</span>
                          <span>Stock: {listing.stockQuantity ?? 0}</span>
                          <span>Submitted: {date(listing.createdAt)}</span>
                        </div>

                        {listing.product && (
                          <ListingCategory listing={listing} categories={categories} />
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                      <div className="mr-2">
                        <p className="font-semibold text-ink">
                          {money(listing.price)}
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                            STATUS_STYLES[listing.status] || 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {listing.status}
                        </span>
                      </div>

                      {listing.status === 'pending' && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => updateStatus(listing, 'active')}
                            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-green-700 px-3 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                          >
                            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                            Approve
                          </button>

                          <button
                            disabled={busy}
                            onClick={() => updateStatus(listing, 'rejected')}
                            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            <X className="h-4 w-4" />
                            Reject
                          </button>
                        </>
                      )}

                      {listing.status === 'active' && (
                        <button
                          disabled={busy}
                          onClick={() => updateStatus(listing, 'inactive')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-semibold text-ink hover:bg-sand disabled:opacity-50"
                        >
                          Deactivate
                        </button>
                      )}

                      {(listing.status === 'inactive' || listing.status === 'rejected') && (
                        <button
                          disabled={busy}
                          onClick={() => updateStatus(listing, 'active')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-green-700 px-3 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" />
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-line p-4">
              <p className="text-xs text-muted">
                Page {pagination.page || page} of {pagination.pages || 1}
                {' · '}
                {pagination.total || 0} results
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-line disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  disabled={page >= (pagination.pages || 1)}
                  onClick={() => setPage((current) => current + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-line disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}