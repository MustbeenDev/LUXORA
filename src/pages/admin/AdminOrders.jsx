import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Download, Search, SearchX, ShoppingBag, X } from 'lucide-react';
import { Link } from 'react-router';
import { AdminPageHeader, EmptyState, OrderStatusBadge, Panel, PaymentBadge } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import Pagination from '../../componentscopy/shop/Pagination';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { api } from '../../services/api';
import { ORDER_SORTS, matchesOrderSearch, ordersToCsv, sortOrders } from '../../utils/adminStats';
import { formatPrice } from '../../utils/format';
import {
  ORDER_STATUSES,
  formatOrderDate,
  getCustomerName,
  getOrderItemCount,
  getOrderStatusId,
} from '../../utils/orders';

const PAGE_SIZE = 10;
const DEFAULTS = { status: 'all', sort: 'newest', seller: 'all', supplier: 'all' };

/** Store Owners that appear in the loaded orders, for the "Sold by" filter. */
function getSellerOptions(orders) {
  const sellers = new Map();
  orders.forEach((order) =>
    (order.sellerOrders || []).forEach((sellerOrder) => {
      if (sellerOrder.sellerId) sellers.set(String(sellerOrder.sellerId), sellerOrder.sellerName || 'Store Owner');
    }),
  );
  return [...sellers.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}

const soldBy = (order, seller) => {
  if (seller === 'all') return true;
  if (seller === 'platform') return (order.items || []).some((item) => !item.sellerId);
  return (order.sellerOrders || []).some((sellerOrder) => String(sellerOrder.sellerId) === seller);
};

const sellerNames = (order) => {
  const names = (order.sellerOrders || []).map((sellerOrder) => sellerOrder.sellerName).filter(Boolean);
  if ((order.items || []).some((item) => !item.sellerId)) names.unshift('LUXORA');
  return names.join(', ');
};

function downloadCsv(orders) {
  const blob = new Blob([ordersToCsv(orders)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Route: /admin/orders  (filters live in the URL: ?status=shipped&q=ali&sort=oldest&page=2) */
export default function AdminOrders() {
  const { orders } = useShop();
  const { searchParams, updateParams, clearParams } = useUrlFilters(DEFAULTS);

  const statusParam = searchParams.get('status');
  const status = ORDER_STATUSES.some((item) => item.id === statusParam) ? statusParam : 'all';
  const query = searchParams.get('q') ?? '';
  const sellerOptions = useMemo(() => getSellerOptions(orders), [orders]);
  const sellerParam = searchParams.get('seller') ?? 'all';
  const supplier = searchParams.get('supplier') ?? 'all';
  const [suppliers, setSuppliers] = useState([]);
  // Order numbers containing products the chosen supplier supplies (worked out by the server).
  const [supplierResult, setSupplierResult] = useState({ supplier: null, ids: new Set() });
  const supplierOrderIds = useMemo(
    () => (supplier === 'all' ? null : supplierResult.supplier === supplier ? supplierResult.ids : new Set()),
    [supplier, supplierResult],
  );

  useEffect(() => {
    api.get('/admin/suppliers').then((data) => setSuppliers(data.suppliers || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (supplier === 'all') return undefined;
    let active = true;
    api
      .get(`/admin/orders?supplier=${encodeURIComponent(supplier)}`)
      .then((data) => active && setSupplierResult({ supplier, ids: new Set((data.orders || []).map((order) => order.id)) }))
      .catch(() => active && setSupplierResult({ supplier, ids: new Set() }));
    return () => {
      active = false;
    };
  }, [supplier]);
  const seller = sellerParam === 'platform' || sellerOptions.some(([id]) => id === sellerParam) ? sellerParam : 'all';
  const sortParam = searchParams.get('sort');
  const sort = ORDER_SORTS.some((item) => item.value === sortParam) ? sortParam : 'newest';

  const searched = useMemo(
    () =>
      orders.filter(
        (order) =>
          matchesOrderSearch(order, query) &&
          soldBy(order, seller) &&
          (!supplierOrderIds || supplierOrderIds.has(order.id)),
      ),
    [orders, query, seller, supplierOrderIds],
  );
  const filtered = useMemo(
    () => sortOrders(status === 'all' ? searched : searched.filter((order) => getOrderStatusId(order) === status), sort),
    [searched, status, sort],
  );
  const tabs = [
    { id: 'all', label: 'All', count: searched.length },
    ...ORDER_STATUSES.map((item) => ({
      ...item,
      count: searched.filter((order) => getOrderStatusId(order) === item.id).length,
    })),
  ];

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = status !== 'all' || query || seller !== 'all' || supplier !== 'all';

  return (
    <>
      <title>{`Orders | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Orders"
        description={`${orders.length} order${orders.length === 1 ? '' : 's'} in total`}
        actions={
          <button type="button" onClick={() => downloadCsv(filtered)} disabled={!filtered.length} className={adminButton.secondary}>
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        }
      />

      <Panel bodyClassName="">
        {/* Status tabs */}
        <nav aria-label="Filter by status" className="border-b border-line">
          <ul className="flex gap-1 overflow-x-auto px-3 pt-2">
            {tabs.map((tab) => {
              const active = tab.id === status;
              return (
                <li key={tab.id} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateParams({ status: tab.id })}
                    className={`flex h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-[13px] font-medium ${
                      active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                    <span className={`rounded-full px-1.5 text-[11px] ${active ? 'bg-ink text-white' : 'bg-page text-muted'}`}>
                      {tab.count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Search + sort */}
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => updateParams({ q: event.target.value })}
              placeholder="Search order number, name, email or phone"
              aria-label="Search orders"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-9 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => updateParams({ q: '' })}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-page hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-[13px] text-muted">
            Sold by
            <select
              value={seller}
              onChange={(event) => updateParams({ seller: event.target.value })}
              className="h-10 max-w-[200px] rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none"
            >
              <option value="all">All sellers</option>
              <option value="platform">LUXORA (platform stock)</option>
              {sellerOptions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-[13px] text-muted">
            Supplier
            <select
              value={supplier}
              onChange={(event) => updateParams({ supplier: event.target.value })}
              className="h-10 max-w-[180px] rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none"
              title="Orders containing products this supplier supplies"
            >
              <option value="all">All suppliers</option>
              {suppliers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.companyName || item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-[13px] text-muted">
            Sort
            <select
              value={sort}
              onChange={(event) => updateParams({ sort: event.target.value })}
              className="h-10 rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none"
            >
              {ORDER_SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          orders.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No orders yet" text="New orders from your store will show up here.">
              <Link to="/admin" className={adminButton.secondary}>
                Go to dashboard
              </Link>
            </EmptyState>
          ) : (
            <EmptyState icon={SearchX} title="No matching orders" text="Try another search or status.">
              {hasFilters && (
                <button type="button" onClick={clearParams} className={adminButton.secondary}>
                  Clear filters
                </button>
              )}
            </EmptyState>
          )
        ) : (
          <>
            {/* Table — tablets and up */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-page/60 text-[12px] uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Order</th>
                    <th scope="col" className="px-3 py-3 font-medium">Customer</th>
                    <th scope="col" className="px-3 py-3 font-medium">Payment</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Total</th>
                    <th scope="col" className="px-3 py-3 font-medium">Status</th>
                    <th scope="col" className="px-5 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((order) => (
                    <tr key={order.id} className="hover:bg-page/60">
                      <td className="px-5 py-3.5">
                        <Link to={`/admin/orders/${order.id}`} className="font-semibold text-ink hover:text-olive">
                          #{order.id}
                        </Link>
                        <span className="block text-[12px] text-muted">{formatOrderDate(order.createdAt)}</span>
                        {sellerNames(order) && (
                          <span className="block max-w-[200px] truncate text-[11.5px] text-olive">Sold by {sellerNames(order)}</span>
                        )}
                      </td>
                      <td className="max-w-[240px] px-3 py-3.5">
                        <span className="block truncate font-medium text-ink">{getCustomerName(order)}</span>
                        <span className="block truncate text-[12px] text-muted">{order.contact.email}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="block text-ink">{order.payment.label}</span>
                        <PaymentBadge order={order} size="sm" className="mt-1" />
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <span className="block font-semibold text-ink">{formatPrice(order.totals.total)}</span>
                        <span className="block text-[12px] text-muted">
                          {getOrderItemCount(order)} item{getOrderItemCount(order) === 1 ? '' : 's'}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <OrderStatusBadge order={order} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          aria-label={`Open order ${order.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cards — phones */}
            <ul className="divide-y divide-line md:hidden">
              {visible.map((order) => (
                <li key={order.id}>
                  <Link to={`/admin/orders/${order.id}`} className="block px-4 py-4 hover:bg-page/60">
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-semibold text-ink">#{order.id}</span>
                      <span className="text-[14px] font-semibold text-ink">{formatPrice(order.totals.total)}</span>
                    </span>
                    <span className="mt-1 block truncate text-[13px] text-ink">{getCustomerName(order)}</span>
                    <span className="mt-0.5 block text-[12px] text-muted">
                      {formatOrderDate(order.createdAt)} · {order.payment.label}
                    </span>
                    {sellerNames(order) && (
                      <span className="mt-0.5 block truncate text-[11.5px] text-olive">Sold by {sellerNames(order)}</span>
                    )}
                    <span className="mt-2.5 flex flex-wrap gap-2">
                      <OrderStatusBadge order={order} />
                      <PaymentBadge order={order} />
                    </span>
                  </Link>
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
    </>
  );
}