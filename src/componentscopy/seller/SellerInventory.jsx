import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Boxes,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AdminPageHeader, StatCard as AdminStatCard } from '../admin/AdminUI';
import { adminButton } from '../admin/adminStyles';
import { api } from '../../services/api';

const getData = (response) =>
  response?.data?.data ?? response?.data ?? response;

const formatMoney = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return '—';

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
};

const stockStatus = {
  in_stock: {
    label: 'In Stock',
    className: 'bg-green-50 text-green-700',
  },
  low_stock: {
    label: 'Low Stock',
    className: 'bg-amber-50 text-amber-700',
  },
  out_of_stock: {
    label: 'Out of Stock',
    className: 'bg-red-50 text-red-700',
  },
};

/** Same stat card as the admin panel. */
function StatCard({ title, value, icon, description }) {
  return (
    <AdminStatCard
      label={title}
      value={Number(value || 0).toLocaleString()}
      hint={description}
      icon={icon}
    />
  );
}

function StatusBadge({ status }) {
  const config = stockStatus[status] || stockStatus.in_stock;

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}>
      {config.label}
    </span>
  );
}

export default function SellerInventory() {
  const [inventory, setInventory] = useState([]);
  const [summary, setSummary] = useState({});
  const [movements, setMovements] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [newStock, setNewStock] = useState('');
  const [note, setNote] = useState('');

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [inventoryResponse, movementResponse] = await Promise.all([
        api.get('/seller/inventory'),
        api.get(`/seller/inventory/movements?page=${page}&limit=10`),
      ]);

      const inventoryData = getData(inventoryResponse);
      const movementData = getData(movementResponse);

      setInventory(inventoryData.inventory || []);
      setSummary(inventoryData.summary || {});
      setMovements(movementData.movements || []);
      setPagination(movementData.pagination || {});
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err.message ||
        'Unable to load inventory.'
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const filteredInventory = inventory.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      item.product?.name?.toLowerCase().includes(query) ||
      item.sellerSKU?.toLowerCase().includes(query) ||
      item.product?.category?.toLowerCase().includes(query);

    const matchesFilter =
      filter === 'all' || item.stockStatus === filter;

    return matchesSearch && matchesFilter;
  });

  const openAdjustment = (item) => {
    setEditing(item);
    setNewStock(String(item.stockQuantity));
    setNote('');
    setNotice('');
  };

  const saveAdjustment = async (event) => {
    event.preventDefault();

    if (!editing || saving) return;

    const quantity = Number(newStock);

    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      setNotice('Enter a valid non-negative whole number.');
      return;
    }

    setSaving(true);
    setNotice('');

    try {
      await api.patch(
        `/seller/inventory/${encodeURIComponent(editing.listingId)}/adjust`,
        {
          newStock: quantity,
          note,
        }
      );

      setEditing(null);
      setNotice('Inventory updated successfully.');
      await loadInventory();
    } catch (err) {
      setNotice(
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        'Unable to update inventory.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7 pb-10">
      <AdminPageHeader
        title="Inventory"
        description="Manage your product stock and track inventory changes."
        actions={
          <button
            type="button"
            onClick={loadInventory}
            disabled={loading}
            className={adminButton.secondary}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div className="flex-1">{error}</div>
          <button onClick={loadInventory} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <CheckCircle2 size={18} />
          {notice}
          <button
            onClick={() => setNotice('')}
            className="ml-auto"
            aria-label="Dismiss"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Listings"
          value={summary.totalListings}
          icon={Package}
          description="Your active and inactive listings"
        />
        <StatCard
          title="Total Units"
          value={summary.totalUnits}
          icon={Boxes}
          description="Units across all listings"
        />
        <StatCard
          title="Low Stock"
          value={summary.lowStockCount}
          icon={AlertCircle}
          description="Products needing attention"
        />
        <StatCard
          title="Out of Stock"
          value={summary.outOfStockCount}
          icon={SlidersHorizontal}
          description="Products with zero quantity"
        />
      </div>

      <section className="overflow-hidden rounded-lg border border-line bg-card">
        <div className="flex flex-col gap-4 border-b border-line p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">
              Product inventory
            </h2>
            <p className="mt-1 text-sm text-muted">
              Review stock levels and make quantity adjustments.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
                className="w-full rounded-md border border-line py-2.5 pl-10 pr-3 text-sm outline-none focus:border-gold sm:w-56"
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-md border border-line bg-card px-3 py-2.5 text-sm outline-none focus:border-gold"
            >
              <option value="all">All stock</option>
              <option value="in_stock">In stock</option>
              <option value="low_stock">Low stock</option>
              <option value="out_of_stock">Out of stock</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-52 items-center justify-center gap-3 text-muted">
            <LoaderCircle className="animate-spin" size={22} />
            Loading inventory...
          </div>
        ) : filteredInventory.length === 0 ? (
          <div className="flex min-h-60 flex-col items-center justify-center px-5 text-center">
            <Package size={38} className="text-muted/60" />
            <h3 className="mt-4 font-bold text-ink">
              No inventory found
            </h3>
            <p className="mt-1 text-sm text-muted">
              Add a seller listing or change your search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-page/60 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-5 py-4">SKU</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Available</th>
                  <th className="px-5 py-4">Stock status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredInventory.map((item) => (
                  <tr key={item.listingId} className="transition hover:bg-page/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {item.product?.image ? (
                          <img
                            src={item.product.image}
                            alt={item.product.name || 'Product'}
                            className="h-12 w-12 rounded-lg border border-line object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-stone-100 text-muted">
                            <Package size={20} />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-ink">
                            {item.product?.name || 'Unknown product'}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {item.product?.category || 'Uncategorized'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {item.sellerSKU || '—'}
                    </td>
                    <td className="px-5 py-4 font-medium text-ink">
                      {formatMoney(item.price)}
                    </td>
                    <td className="px-5 py-4 font-bold text-ink">
                      {item.stockQuantity}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={item.stockStatus} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openAdjustment(item)}
                        className="rounded-md bg-ink px-3 py-2 text-xs font-semibold text-white transition hover:bg-olive"
                      >
                        Adjust stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-line bg-card">
        <div className="border-b border-line p-5">
          <h2 className="text-[15px] font-semibold text-ink">
            Inventory movement history
          </h2>
          <p className="mt-1 text-sm text-muted">
            Recent stock adjustments recorded in your account.
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-muted">
            <LoaderCircle className="animate-spin" size={18} />
            Loading movements...
          </div>
        ) : movements.length === 0 ? (
          <div className="flex min-h-32 flex-col items-center justify-center text-center">
            <Clock size={25} className="text-muted/60" />
            <p className="mt-2 text-sm text-muted">
              No inventory movements recorded yet.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-line">
              {movements.map((movement) => (
                <div
                  key={movement._id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className={`rounded-lg p-2 ${movement.quantityChange >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {movement.quantityChange >= 0 ? (
                        <ArrowUp size={18} />
                      ) : (
                        <ArrowDown size={18} />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-ink">
                        {movement.product?.name || 'Product inventory'}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {movement.note || 'Stock adjustment'} · {formatDate(movement.createdAt)}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {movement.previousQuantity} → {movement.newQuantity} units
                      </p>
                    </div>
                  </div>

                  <span className={`font-bold ${movement.quantityChange >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {movement.quantityChange > 0 ? '+' : ''}
                    {movement.quantityChange}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-line p-4">
              <p className="text-xs text-muted">
                Page {pagination.page || page} of {pagination.totalPages || 1}
                {' · '}
                {pagination.total || movements.length} movements
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-md border border-line px-3 py-2 text-xs font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= (pagination.totalPages || 1) || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-md border border-line px-3 py-2 text-xs font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={saveAdjustment}
            className="w-full max-w-md rounded-lg bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-gold">
                  Stock adjustment
                </p>
                <h2 className="mt-1 font-serif text-[24px] leading-tight text-ink">
                  Update inventory
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {editing.product?.name || 'Selected product'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-2 text-muted hover:bg-stone-100 hover:text-ink"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-ink">
                New stock quantity
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={newStock}
                onChange={(event) => setNewStock(event.target.value)}
                className="w-full rounded-md border border-line px-4 py-3 text-lg font-bold outline-none focus:border-gold"
              />
              <p className="mt-2 text-xs text-muted">
                Current quantity: {editing.stockQuantity}
              </p>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-ink">
                Adjustment note
              </label>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={250}
                rows={3}
                placeholder="Explain why stock is being adjusted..."
                className="w-full resize-none rounded-md border border-line px-4 py-3 text-sm outline-none focus:border-gold"
              />
              <p className="mt-1 text-right text-xs text-muted">
                {note.length}/250
              </p>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={saving}
                className="flex-1 rounded-md border border-line px-4 py-3 text-sm font-semibold text-ink hover:bg-page/60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white hover:bg-olive disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}