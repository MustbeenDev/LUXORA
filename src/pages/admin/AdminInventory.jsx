
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Boxes,
  CheckCircle2,
  CircleAlert,
  Clock,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { api } from '../../services/api';

const selectClasses =
  'h-10 rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none';

const movementLabels = {
  purchase_received: 'Purchase received',
  manual_in: 'Manual stock in',
  manual_out: 'Manual stock out',
  damaged: 'Damaged stock',
  returned: 'Returned',
  adjustment: 'Stock adjustment',
  sale: 'Sold (customer order)',
  sale_restored: 'Order cancelled – stock back',
};

function formatDate(date) {
  if (!date) return '—';

  return new Date(date).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function StockBadge({ status }) {
  const styles = {
    in_stock: 'bg-olive/10 text-olive',
    low_stock: 'bg-gold/15 text-gold',
    out_of_stock: 'bg-red-100 text-red-700',
  };

  const labels = {
    in_stock: 'In stock',
    low_stock: 'Low stock',
    out_of_stock: 'Out of stock',
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles[status] || styles.in_stock}`}>
      {labels[status] || 'In stock'}
    </span>
  );
}

function SummaryCard({ icon: Icon, label, value, description }) {
  return (
    <div className="rounded-lg border border-line bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-muted">{label}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand">
          <Icon className="h-5 w-5 text-ink" />
        </span>
      </div>
      <p className="mt-3 font-serif text-[30px] leading-none text-ink">
        {Number(value || 0).toLocaleString()}
      </p>
      <p className="mt-2 text-[12px] text-muted">{description}</p>
    </div>
  );
}

export default function AdminInventory() {
  const [overview, setOverview] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [movementFilter, setMovementFilter] = useState('all');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [form, setForm] = useState({
    type: 'manual_in',
    quantity: '',
    newStock: '',
    note: '',
  });

  const loadInventory = useCallback(async () => {
    setLoading(true);

    try {
      const [overviewResponse, movementResponse] = await Promise.all([
        api.get('/admin/inventory/overview'),
        api.get(`/admin/inventory/movements?page=${page}&limit=10`),
      ]);

      setOverview(overviewResponse);
      setMovements(movementResponse.movements || []);
      setTotalPages(movementResponse.pagination?.totalPages || 1);
    } catch (error) {
      setNotice({
        type: 'error',
        text: error.message || 'Unable to load inventory.',
      });
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const products = overview?.products || [];
  const summary = overview?.summary || {};

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name?.toLowerCase().includes(query) ||
        String(product.id).includes(query);

      const matchesStock =
        stockFilter === 'all' ||
        product.stockStatus === stockFilter;

      return matchesSearch && matchesStock;
    });
  }, [products, search, stockFilter]);

  const filteredMovements = useMemo(() => {
    if (movementFilter === 'all') return movements;

    return movements.filter((movement) => movement.type === movementFilter);
  }, [movements, movementFilter]);

  const openAdjustment = (product) => {
    setSelectedProduct(product);

    setForm({
      type: 'manual_in',
      quantity: '',
      newStock: String(product.stockQuantity ?? 0),
      note: '',
    });

    setAdjustmentOpen(true);
    setNotice(null);
  };

  const closeAdjustment = () => {
    if (saving) return;

    setAdjustmentOpen(false);
    setSelectedProduct(null);
  };

  const handleAdjustment = async (event) => {
    event.preventDefault();

    if (!selectedProduct) return;

    setSaving(true);
    setNotice(null);

    try {
      const payload = {
        productId: selectedProduct.id,
        type: form.type,
        note: form.note.trim(),
      };

      if (form.type === 'adjustment') {
        payload.newStock = Number(form.newStock);
      } else {
        payload.quantity = Number(form.quantity);
      }

      await api.post('/admin/inventory/adjust', payload);

      setAdjustmentOpen(false);
      setSelectedProduct(null);

      setNotice({
        type: 'success',
        text: `Stock updated for ${selectedProduct.name}.`,
      });

      await loadInventory();
    } catch (error) {
      setNotice({
        type: 'error',
        text: error.message || 'Stock adjustment failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const changeForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  return (
    <>
      <title>Inventory | LUXORA Admin</title>

      <AdminPageHeader
        title="Inventory & Stock"
        description="Monitor product stock, make adjustments and review stock movements."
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

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`mb-5 flex items-center gap-2 rounded-md border px-4 py-3 text-[13px] ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-olive/30 bg-olive/10 text-ink'
          }`}
        >
          {notice.type === 'error' ? (
            <CircleAlert className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-olive" />
          )}

          <span>{notice.text}</span>

          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="ml-auto rounded-full p-1 hover:bg-card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={Boxes}
          label="Total products"
          value={summary.totalProducts}
          description="Products in your catalogue"
        />

        <SummaryCard
          icon={ArrowUp}
          label="Total stock units"
          value={summary.totalUnits}
          description="Units currently available in stock"
        />

        <SummaryCard
          icon={AlertTriangle}
          label="Low stock"
          value={summary.lowStockCount}
          description="Products needing replenishment"
        />

        <SummaryCard
          icon={CircleAlert}
          label="Out of stock"
          value={summary.outOfStockCount}
          description="Products with zero available units"
        />
      </div>

      <Panel
        title="Product stock"
        description="Current stock quantity for each product."
        className="mb-6"
        bodyClassName=""
      >
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product name or ID"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13px] text-ink focus:border-gold focus:outline-none"
            />
          </div>

          <select
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
            className={selectClasses}
            aria-label="Filter stock status"
          >
            <option value="all">All stock</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </select>
        </div>

        {loading ? (
          <div className="p-10 text-center text-[13px] text-muted">
            Loading inventory...
          </div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No products found"
            text="Try changing your search or stock filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead className="bg-page/60 text-[11px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-3 py-3 font-medium">Product ID</th>
                  <th className="px-3 py-3 text-center font-medium">Quantity</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-page/40">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt=""
                            className="h-11 w-11 rounded-md border border-line object-cover"
                          />
                        ) : (
                          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-sand">
                            <Boxes className="h-5 w-5 text-muted" />
                          </span>
                        )}

                        <span className="font-medium text-ink">
                          {product.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-4 text-muted">
                      #{product.id}
                    </td>

                    <td className="px-3 py-4 text-center font-semibold tabular-nums text-ink">
                      {product.stockQuantity ?? 0}
                    </td>

                    <td className="px-3 py-4">
                      <StockBadge status={product.stockStatus} />
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openAdjustment(product)}
                        className={adminButton.secondary}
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

        <div className="border-t border-line px-5 py-3 text-[12px] text-muted">
          Showing {filteredProducts.length} of {products.length} products
        </div>
      </Panel>

      <Panel
        title="Stock movement history"
        description="A record of stock received, added, removed and adjusted."
        bodyClassName=""
      >
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-muted">
            Latest stock movements
          </p>

          <select
            value={movementFilter}
            onChange={(event) => setMovementFilter(event.target.value)}
            className={selectClasses}
            aria-label="Filter movement type"
          >
            <option value="all">All movements</option>
            {Object.entries(movementLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="p-10 text-center text-[13px] text-muted">
            Loading movements...
          </div>
        ) : filteredMovements.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No stock movements yet"
            text="Stock changes will appear here when products are received or adjusted."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="bg-page/60 text-[11px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-3 py-3 font-medium">Movement</th>
                  <th className="px-3 py-3 text-center font-medium">Change</th>
                  <th className="px-3 py-3 text-center font-medium">Before</th>
                  <th className="px-3 py-3 text-center font-medium">After</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {filteredMovements.map((movement) => {
                  const isIncrease =
                    [
                      'purchase_received',
                      'manual_in',
                      'returned',
                      'sale_restored',
                    ].includes(movement.type) ||
                    (movement.type === 'adjustment' && movement.stockAfter > movement.stockBefore);

                  return (
                    <tr key={movement._id || movement.id} className="hover:bg-page/40">
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">
                          {movement.productName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          ID: {movement.productId}
                        </p>
                        {movement.referenceNumber && (
                          <p className="mt-0.5 text-[11px] text-muted">
                            Ref: {movement.referenceNumber}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4 text-muted">
                        {movementLabels[movement.type] || movement.type}
                      </td>

                      <td className={`px-3 py-4 text-center font-semibold tabular-nums ${isIncrease ? 'text-olive' : 'text-red-600'}`}>
                        {isIncrease ? '+' : '-'}{movement.quantity}
                      </td>

                      <td className="px-3 py-4 text-center tabular-nums text-muted">
                        {movement.stockBefore}
                      </td>

                      <td className="px-3 py-4 text-center font-medium tabular-nums text-ink">
                        {movement.stockAfter}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-[12px] text-muted">
                        {formatDate(movement.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-line px-5 py-3">
          <span className="text-[12px] text-muted">
            Page {page} of {totalPages}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className={adminButton.secondary}
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className={adminButton.secondary}
            >
              Next
            </button>
          </div>
        </div>
      </Panel>

      {adjustmentOpen && selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAdjustment();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-adjust-title"
            className="w-full max-w-md rounded-lg border border-line bg-card shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 id="inventory-adjust-title" className="font-serif text-xl text-ink">
                  Adjust stock
                </h2>
                <p className="mt-1 text-[12px] text-muted">
                  {selectedProduct.name} · Current stock: {selectedProduct.stockQuantity}
                </p>
              </div>

              <button
                type="button"
                onClick={closeAdjustment}
                disabled={saving}
                aria-label="Close"
                className="rounded-full p-2 text-muted hover:bg-sand"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustment} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-ink">
                  Adjustment type
                </label>

                <select
                  value={form.type}
                  onChange={(event) => changeForm('type', event.target.value)}
                  className={`${selectClasses} w-full`}
                >
                  <option value="manual_in">Add stock</option>
                  <option value="manual_out">Remove stock</option>
                  <option value="damaged">Damaged stock</option>
                  <option value="adjustment">Set exact stock quantity</option>
                </select>
              </div>

              {form.type === 'adjustment' ? (
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-ink">
                    New stock quantity
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.newStock}
                    onChange={(event) => changeForm('newStock', event.target.value)}
                    className={`${selectClasses} w-full`}
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-ink">
                    Quantity
                  </label>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={form.quantity}
                    onChange={(event) => changeForm('quantity', event.target.value)}
                    placeholder="Enter quantity"
                    className={`${selectClasses} w-full`}
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-ink">
                  Note (optional)
                </label>

                <textarea
                  rows="3"
                  maxLength="500"
                  value={form.note}
                  onChange={(event) => changeForm('note', event.target.value)}
                  placeholder="Reason for this stock adjustment..."
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-[13px] text-ink focus:border-gold focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeAdjustment}
                  disabled={saving}
                  className={adminButton.secondary}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className={adminButton.primary}
                >
                  {saving ? 'Saving...' : 'Save adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
