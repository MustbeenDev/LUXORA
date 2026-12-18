/**
 * Supplier Portal — marketplace pages: overview, orders (with buyer details), product
 * analytics, supply products, categories and marketplace demand.
 * All data comes from /api/supplier/* and is scoped to the signed-in supplier.
 */
import { useEffect, useMemo, useState } from 'react';
import { useApiData } from '../../hooks/useApiData';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  FolderPlus,
  Package,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  Truck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import CategoryPicker from '../common/CategoryPicker';
import {
  formatDay,
  formatMoney,
  supplierCategories,
  supplierOrders,
  supplierProducts,
} from '../../services/marketplaceApi';
import {
  EmptyRow,
  ErrorBox,
  Loading,
  Notice,
  PageHeading,
  Pager,
  StatTile,
  StatusPill,
  inputClass,
  panelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './supplierUi';

const ORDER_TABS = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'];

function BuyerCell({ buyer }) {
  if (!buyer) return '—';
  return (
    <span className="block min-w-0">
      <span className="flex items-center gap-1.5 truncate font-semibold text-ink">
        {buyer.type === 'store_owner' ? <Building2 size={13} className="shrink-0 text-olive" /> : <ShieldCheck size={13} className="shrink-0 text-olive" />}
        {buyer.name}
      </span>
      <span className="block truncate text-[11px] text-muted">
        {buyer.type === 'store_owner' ? [buyer.contactName, buyer.city].filter(Boolean).join(' · ') || 'Store Owner' : buyer.label}
      </span>
    </span>
  );
}

/** Link to the orders list filtered to one buyer (LUXORA or one Store Owner). */
function buyerOrdersLink(buyer) {
  if (!buyer?.filter) return '/supplier/orders';
  const query = new URLSearchParams({ buyer: buyer.filter, buyerName: buyer.name || '' });
  return `/supplier/orders?${query}`;
}

function buyerForCell(buyer) {
  return { ...buyer, label: buyer.type === 'platform' ? 'LUXORA (platform)' : 'Store Owner' };
}

/** "Mustbeen Interiors · 6, LUXORA · 3" — who bought a product, most units first. */
function BoughtBy({ row }) {
  if (!row.topBuyers?.length) return <span className="text-muted">—</span>;
  const more = (row.uniqueBuyers || 0) - row.topBuyers.length;
  return (
    <span className="block space-y-0.5">
      {row.topBuyers.map((buyer) => (
        <span key={buyer.key} className="flex items-center gap-1.5">
          {buyer.type === 'store_owner'
            ? <Building2 size={12} className="shrink-0 text-olive" />
            : <ShieldCheck size={12} className="shrink-0 text-olive" />}
          <span className="max-w-[160px] truncate font-medium text-ink">{buyer.name}</span>
          <span className="text-muted">· {buyer.quantity} units</span>
        </span>
      ))}
      {more > 0 && <span className="block text-[11px] text-muted">+{more} more</span>}
    </span>
  );
}

function DemandBar({ share }) {
  const value = Number(share) || 0;
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-20 rounded-full bg-sand">
        <span className="block h-1.5 rounded-full bg-gold" style={{ width: `${Math.min(100, Math.max(value ? 4 : 0, value))}%` }} />
      </span>
      <span className="w-10 text-right text-muted">{value}%</span>
    </span>
  );
}

function RankBadge({ rank }) {
  if (!rank) return <span className="text-muted/60">—</span>;
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-olive">
        <Trophy size={11} /> #1
      </span>
    );
  }
  return <span className="text-xs font-bold text-muted">#{rank}</span>;
}

/* --------------------------------- Overview -------------------------------- */

export function SupplierOverview() {
  const { data, loading, error, reload } = useApiData(() => supplierOrders.dashboard(), JSON.stringify([]));

  if (loading) return <Loading label="Loading dashboard…" />;
  if (error) return <ErrorBox message={error} retry={reload} />;

  const s = data.summary || {};
  const statusTiles = [
    { key: 'pending', title: 'Pending', value: s.pendingOrders, icon: Clock, tone: 'amber' },
    { key: 'processing', title: 'Processing', value: s.processingOrders, icon: ClipboardList, tone: 'indigo' },
    { key: 'shipped', title: 'Shipped', value: s.shippedOrders, icon: Truck, tone: 'sky' },
    { key: 'delivered', title: 'Delivered', value: s.deliveredOrders, icon: PackageCheck, tone: 'green' },
    { key: 'cancelled', title: 'Cancelled', value: s.cancelledOrders, icon: XCircle, tone: 'red' },
  ];

  return (
    <>
      <PageHeading
        eyebrow="OVERVIEW"
        title="Dashboard"
        description={`Your supplier overview${data.supplier?.companyName ? ` for ${data.supplier.companyName}` : ''}. All figures come from your orders and products.`}
      >
        <Link to="/supplier/orders" className={primaryButtonClass}>View orders <ArrowRight size={16} /></Link>
      </PageHeading>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile title="Supplied products" value={s.suppliedProducts ?? 0} note={`${s.approvedProducts ?? 0} approved · ${s.pendingProducts ?? 0} in review`} icon={Boxes} />
        <StatTile title="Orders received" value={s.totalOrders ?? 0} note="All buyers" icon={Package} />
        <StatTile title="Quantity ordered" value={s.totalQuantityOrdered ?? 0} note="Units (excl. cancelled)" icon={BarChart3} />
        <StatTile title="Supply value" value={formatMoney(s.totalPurchaseAmount)} note="Excl. cancelled" icon={Wallet} />
        <StatTile title="Paid to you" value={formatMoney(s.totalPaid)} icon={CheckCircle2} tone="green" />
        <StatTile title="Outstanding" value={formatMoney(s.totalDue)} icon={CreditCard} tone="amber" />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {statusTiles.map((tile) => (
          <Link key={tile.key} to={`/supplier/orders?status=${tile.key}`} className="block">
            <StatTile title={`${tile.title} orders`} value={tile.value ?? 0} icon={tile.icon} tone={tile.tone} />
          </Link>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <section className={panelClass}>
          <div className="flex items-center justify-between border-b border-line p-5">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Recent orders</h2>
              <p className="mt-1 text-xs text-muted">Latest orders containing your products</p>
            </div>
            <Link to="/supplier/orders" className="flex items-center gap-1 text-xs font-semibold text-olive">All orders <ArrowRight size={14} /></Link>
          </div>
          {!data.recentPurchases?.length ? (
            <EmptyRow icon={Package} title="No orders yet" text="Orders from LUXORA and Store Owners appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentPurchases.map((order) => (
                <li key={order._id}>
                  <Link to={`/supplier/orders/${order._id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-page/60">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{order.purchaseNumber}</span>
                      <span className="block truncate text-xs text-muted">{order.buyerName} · {order.itemCount} units · {formatDay(order.orderDate)}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-semibold">{formatMoney(order.total)}</span>
                      <StatusPill status={order.fulfillmentStatus} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={panelClass}>
          <div className="flex items-center justify-between border-b border-line p-5">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Top products</h2>
              <p className="mt-1 text-xs text-muted">By quantity ordered</p>
            </div>
            <Link to="/supplier/analytics" className="flex items-center gap-1 text-xs font-semibold text-olive">Analytics <ArrowRight size={14} /></Link>
          </div>
          {!data.topProducts?.length ? (
            <EmptyRow icon={BarChart3} title="No product orders yet" />
          ) : (
            <ul className="space-y-3 p-5">
              {data.topProducts.map((product) => {
                const max = data.topProducts[0].quantity || 1;
                return (
                  <li key={product.key}>
                    <div className="flex justify-between text-xs">
                      <span className="truncate font-semibold text-ink">{product.name}</span>
                      <span className="text-muted">{product.quantity} units · {product.timesOrdered}×</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-sand">
                      <div className="h-2 rounded-full bg-gold" style={{ width: `${Math.max(6, (product.quantity / max) * 100)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className={`${panelClass} mt-5`}>
        <div className="flex items-center justify-between border-b border-line p-5">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Who orders from you</h2>
            <p className="mt-1 text-xs text-muted">Your top buyers by units ordered (cancelled orders not counted)</p>
          </div>
          <Link to="/supplier/analytics" className="flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-olive">All buyers <ArrowRight size={14} /></Link>
        </div>
        {!data.topBuyers?.length ? (
          <EmptyRow icon={Users} title="No buyers yet" text="LUXORA and Store Owners who order your products appear here." />
        ) : (
          <ul className="divide-y divide-line">
            {data.topBuyers.map((buyer) => (
              <li key={buyer.key}>
                <Link to={buyerOrdersLink(buyer)} className="flex items-center gap-3 px-5 py-3 hover:bg-page/60">
                  <span className="min-w-0 flex-1 text-sm">
                    <BuyerCell buyer={buyerForCell(buyer)} />
                    <span className="mt-0.5 block truncate text-[11px] text-muted">
                      Buys most: {buyer.products.map((product) => `${product.name} (${product.quantity})`).join(', ')}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-xs">
                    <span className="block text-sm font-semibold text-ink">{buyer.units} units</span>
                    <span className="text-muted">{buyer.orders} {buyer.orders === 1 ? 'order' : 'orders'} · {formatMoney(buyer.value)}</span>
                  </span>
                  <ArrowRight size={15} className="shrink-0 text-olive" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/* ---------------------------------- Orders --------------------------------- */

export function SupplierOrders() {
  const [params, setParams] = useSearchParams();
  const status = ORDER_TABS.includes(params.get('status')) ? params.get('status') : 'all';
  const product = params.get('product') || '';
  const buyer = params.get('buyer') || '';
  const buyerName = params.get('buyerName') || '';
  const [search, setSearch] = useState(params.get('search') || '');
  const [buyerType, setBuyerType] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [debounced, setDebounced] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, loading, error, reload } = useApiData(
    () => supplierOrders.list({ status, search: debounced.trim(), buyerType, buyer, from, to, product, page, limit: 10 }), JSON.stringify([status, debounced, buyerType, buyer, from, to, product, page]));

  const setStatus = (value) => {
    setPage(1);
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete('status');
    else next.set('status', value);
    setParams(next, { replace: true });
  };

  const orders = data?.orders || [];

  return (
    <>
      <PageHeading eyebrow="ORDERS" title="Product Orders" description="Every order that contains your products, who bought them and where each order stands." />

      <section className={panelClass}>
        <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-2" role="tablist">
          {ORDER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={status === tab}
              onClick={() => setStatus(tab)}
              className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold capitalize ${status === tab ? 'border-gold text-ink' : 'border-transparent text-muted hover:text-ink'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="grid gap-3 border-b border-line p-4 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order no., product, SKU or buyer" className={`${inputClass} pl-9`} aria-label="Search orders" />
          </div>
          <select value={buyerType} onChange={(e) => { setBuyerType(e.target.value); setPage(1); }} className={inputClass} aria-label="Buyer type">
            <option value="all">All buyers</option>
            <option value="store_owner">Store Owners</option>
            <option value="platform">LUXORA platform</option>
          </select>
          <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={inputClass} aria-label="From date" />
          <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className={inputClass} aria-label="To date" />
          {product && (
            <p className="flex items-center gap-2 text-xs text-muted md:col-span-4">
              Showing orders for one product.
              <button type="button" onClick={() => { const next = new URLSearchParams(params); next.delete('product'); setPage(1); setParams(next); }} className="inline-flex items-center gap-1 font-semibold text-olive">
                <X size={12} /> Clear
              </button>
            </p>
          )}
          {buyer && (
            <p className="flex items-center gap-2 text-xs text-muted md:col-span-4">
              <span>Showing orders from <span className="font-semibold text-ink">{buyerName || (buyer === 'platform' ? 'LUXORA Marketplace' : 'one buyer')}</span></span>
              <button type="button" onClick={() => { const next = new URLSearchParams(params); next.delete('buyer'); next.delete('buyerName'); setPage(1); setParams(next); }} className="inline-flex items-center gap-1 font-semibold text-olive">
                <X size={12} /> Clear
              </button>
            </p>
          )}
        </div>

        {error ? (
          <div className="p-5"><ErrorBox message={error} retry={reload} /></div>
        ) : loading && !data ? (
          <Loading label="Loading orders…" />
        ) : !orders.length ? (
          <EmptyRow icon={Package} title="No orders found" text="Try another status, search or date range." />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full whitespace-nowrap text-left text-xs">
                <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-5 py-3 font-bold">Order</th>
                    <th className="px-3 py-3 font-bold">Buyer</th>
                    <th className="px-3 py-3 font-bold">Products</th>
                    <th className="px-3 py-3 text-right font-bold">Qty</th>
                    <th className="px-3 py-3 text-right font-bold">Total</th>
                    <th className="px-3 py-3 font-bold">Payment</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-5 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-page/60">
                      <td className="px-5 py-3">
                        <Link to={`/supplier/orders/${order.id}`} className="font-semibold text-ink hover:text-olive">{order.orderNumber}</Link>
                        <span className="block text-[11px] text-muted">{formatDay(order.orderDate)}</span>
                      </td>
                      <td className="max-w-[200px] px-3 py-3"><BuyerCell buyer={order.buyer} /></td>
                      <td className="max-w-[240px] px-3 py-3">
                        <span className="block truncate font-medium text-ink">{order.items[0]?.productName}</span>
                        <span className="block truncate text-[11px] text-muted">
                          {order.items[0]?.sku && `SKU ${order.items[0].sku}`}{order.items.length > 1 ? ` · +${order.items.length - 1} more` : ''}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold">{order.itemCount}</td>
                      <td className="px-3 py-3 text-right font-semibold">{formatMoney(order.total)}</td>
                      <td className="px-3 py-3"><StatusPill status={order.paymentStatus} /></td>
                      <td className="px-3 py-3"><StatusPill status={order.fulfillmentStatus} /></td>
                      <td className="px-5 py-3 text-right">
                        <Link to={`/supplier/orders/${order.id}`} aria-label={`Open ${order.orderNumber}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-olive hover:bg-orange-50"><ArrowRight size={16} /></Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {orders.map((order) => (
                <li key={order.id}>
                  <Link to={`/supplier/orders/${order.id}`} className="block space-y-1.5 px-4 py-3.5">
                    <span className="flex justify-between gap-2 text-sm font-semibold"><span>{order.orderNumber}</span><span>{formatMoney(order.total)}</span></span>
                    <BuyerCell buyer={order.buyer} />
                    <span className="block truncate text-xs text-muted">{order.items.map((item) => `${item.quantity}× ${item.productName}`).join(', ')}</span>
                    <span className="flex gap-2"><StatusPill status={order.fulfillmentStatus} /><StatusPill status={order.paymentStatus} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {data && <Pager page={page} totalPages={data.pagination?.totalPages} total={data.pagination?.total} onChange={setPage} />}
      </section>
    </>
  );
}

export function SupplierOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload, setData } = useApiData(() => supplierOrders.get(id), JSON.stringify([id]));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  if (loading) return <Loading label="Loading order…" />;
  if (error) return <ErrorBox message={error} retry={reload} />;

  const order = data.order;
  const buyer = order.buyer;

  const move = async (status) => {
    setSaving(status);
    setActionError('');
    setNotice('');
    try {
      const result = await supplierOrders.updateFulfillment(order.id, status, note.trim());
      setData({ order: result.order });
      setNote('');
      setNotice(result.message);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving('');
    }
  };

  return (
    <>
      <button type="button" onClick={() => navigate('/supplier/orders')} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-olive">
        <ArrowLeft size={16} /> All orders
      </button>
      <PageHeading eyebrow="ORDER" title={order.orderNumber} description={`Placed ${formatDay(order.orderDate)}${order.expectedDate ? ` · expected ${formatDay(order.expectedDate)}` : ''}`}>
        <StatusPill status={order.fulfillmentStatus} />
        <StatusPill status={order.paymentStatus} />
      </PageHeading>

      <div className="space-y-3">
        <Notice>{notice}</Notice>
        {actionError && <ErrorBox message={actionError} />}
      </div>

      <div className="mt-3 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className={panelClass}>
            <h2 className="border-b border-line p-5 text-sm font-bold">Products ordered</h2>
            <ul className="divide-y divide-line">
              {order.items.map((item, index) => (
                <li key={`${item.sku}-${index}`} className="flex items-center gap-4 p-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand">
                    {item.productImage ? <img src={item.productImage} alt="" className="h-full w-full object-cover" /> : <Package size={20} className="text-olive" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.productName}</span>
                    <span className="block text-xs text-muted">{item.sku ? `SKU ${item.sku}` : `Catalog #${item.productId}`}</span>
                    <span className="block text-xs text-muted">{item.quantity} × {formatMoney(item.unitPrice)}{item.receivedQuantity ? ` · ${item.receivedQuantity} received` : ''}</span>
                  </span>
                  <span className="text-sm font-semibold">{formatMoney(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line p-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              {order.shippingCost > 0 && <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{formatMoney(order.shippingCost)}</dd></div>}
              {order.otherCost > 0 && <div className="flex justify-between"><dt className="text-muted">Other</dt><dd>{formatMoney(order.otherCost)}</dd></div>}
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
              <div className="flex justify-between text-green-700"><dt>Paid</dt><dd>{formatMoney(order.amountPaid)}</dd></div>
              <div className="flex justify-between text-amber-700"><dt>Outstanding</dt><dd>{formatMoney(order.balanceDue)}</dd></div>
            </dl>
          </section>

          {order.payments?.length > 0 && (
            <section className={panelClass}>
              <h2 className="border-b border-line p-5 text-sm font-bold">Payments received</h2>
              <ul className="divide-y divide-line text-sm">
                {order.payments.map((payment, index) => (
                  <li key={index} className="flex justify-between px-5 py-3">
                    <span>{formatDay(payment.paidAt)} · <span className="capitalize">{payment.paymentMethod}</span>{payment.referenceNumber ? ` · ${payment.referenceNumber}` : ''}</span>
                    <span className="font-semibold">{formatMoney(payment.amount)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="space-y-5">
          <section className={`${panelClass} p-5`}>
            <h2 className="text-[15px] font-semibold">Buyer</h2>
            {buyer.type === 'store_owner' ? (
              <dl className="mt-3 space-y-2 text-sm">
                <div><dt className="text-xs text-muted">Store</dt><dd className="font-semibold">{buyer.name}</dd></div>
                {buyer.contactName && <div><dt className="text-xs text-muted">Contact</dt><dd>{buyer.contactName}</dd></div>}
                {buyer.email && <div><dt className="text-xs text-muted">Email</dt><dd><a href={`mailto:${buyer.email}`} className="text-olive hover:underline">{buyer.email}</a></dd></div>}
                {buyer.phone && <div><dt className="text-xs text-muted">Phone</dt><dd>{buyer.phone}</dd></div>}
                {(buyer.address || buyer.city) && <div><dt className="text-xs text-muted">Deliver to</dt><dd>{[buyer.address, buyer.city, buyer.country].filter(Boolean).join(', ')}</dd></div>}
                <p className="pt-1 text-[11px] text-muted">Business details shared by the Store Owner for this order.</p>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-muted">LUXORA Marketplace (platform purchase). LUXORA receives and pays for this order.</p>
            )}
          </section>

          <section className={`${panelClass} p-5`}>
            <h2 className="text-[15px] font-semibold">Fulfilment</h2>
            {order.nextStatuses?.length ? (
              <div className="mt-3 space-y-3">
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note, e.g. courier and tracking number (optional)" className={inputClass} />
                <div className="flex flex-wrap gap-2">
                  {order.nextStatuses.map((status) => (
                    <button key={status} type="button" disabled={Boolean(saving)} onClick={() => move(status)} className={status === 'shipped' ? primaryButtonClass : secondaryButtonClass}>
                      {status === 'shipped' ? <Truck size={16} /> : <ClipboardList size={16} />}
                      {saving === status ? 'Saving…' : `Mark as ${status}`}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted">The buyer confirms delivery when the goods arrive.</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">No further action needed from you.</p>
            )}
            <ol className="mt-5 space-y-3 border-l-2 border-sand pl-4">
              {(order.fulfillmentHistory || []).slice().reverse().map((entry, index) => (
                <li key={index} className="relative text-sm">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white bg-gold" />
                  <span className="font-semibold capitalize">{entry.status}</span>
                  <span className="ml-2 text-xs text-muted">{formatDay(entry.at)}{entry.by ? ` · ${entry.by.replace('_', ' ')}` : ''}</span>
                  {entry.note && <p className="text-xs text-muted">{entry.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}

/* --------------------------------- Analytics ------------------------------- */

export function SupplierAnalytics() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data, loading, error, reload } = useApiData(
    async () => {
      const [products, monthly] = await Promise.all([supplierOrders.productAnalytics({ from, to }), supplierOrders.monthly(12)]);
      return { ...products, months: monthly.months };
    }, JSON.stringify([from, to]));

  const maxMonth = useMemo(() => Math.max(1, ...(data?.months || []).map((m) => m.quantity)), [data]);

  return (
    <>
      <PageHeading eyebrow="ANALYTICS" title="Product Performance" description="How often each of your products is ordered, which ones are most in demand, and who orders them.">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${inputClass} sm:w-44`} aria-label="From date" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputClass} sm:w-44`} aria-label="To date" />
      </PageHeading>

      {error ? <ErrorBox message={error} retry={reload} /> : loading && !data ? <Loading /> : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            <StatTile title="Products" value={data.totals.products} icon={Boxes} />
            <StatTile title="Products ordered" value={data.totals.orderedProducts} note={`${data.noOrderProducts.length} without orders`} icon={PackageCheck} tone="green" />
            <StatTile title="Units ordered" value={data.totals.quantityOrdered} icon={BarChart3} />
            <StatTile title="Order value" value={formatMoney(data.totals.orderValue)} icon={Wallet} />
            <StatTile title="Buyers" value={data.totals.buyers ?? 0} note="LUXORA + Store Owners" icon={Users} />
          </div>

          {data.topProducts?.length > 0 && (
            <section className={`${panelClass} p-5`}>
              <h2 className="text-[15px] font-semibold">Most in demand</h2>
              <p className="mt-1 text-xs text-muted">Your products ranked by units ordered{from || to ? ' in this period' : ''}</p>
              <ol className="mt-4 grid gap-3 md:grid-cols-3">
                {data.topProducts.slice(0, 3).map((row) => (
                  <li key={row.key} className={`rounded-lg border p-4 ${row.demandRank === 1 ? 'border-gold/40 bg-gold/5' : 'border-line'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <RankBadge rank={row.demandRank} />
                      <span className="text-[11px] text-muted">{row.demandShare}% of units</span>
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-ink">{row.name}</p>
                    <p className="mt-1 text-xs text-muted">{row.quantityOrdered} units · {row.timesOrdered} {row.timesOrdered === 1 ? 'order' : 'orders'} · {formatMoney(row.orderValue)}</p>
                    {row.topBuyers?.[0] && (
                      <p className="mt-2 truncate text-[11px] text-muted">Top buyer: <span className="font-semibold text-ink">{row.topBuyers[0].name}</span> ({row.topBuyers[0].quantity} units)</p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className={`${panelClass} p-5`}>
            <h2 className="text-[15px] font-semibold">Monthly orders (last 12 months)</h2>
            <div className="mt-4 flex h-44 items-end gap-2" role="img" aria-label="Units ordered per month">
              {data.months.map((month) => (
                <div key={month.month} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] font-semibold text-muted">{month.quantity || ''}</span>
                  <div className="w-full rounded-t-md bg-gold/85" style={{ height: `${(month.quantity / maxMonth) * 120}px`, minHeight: month.quantity ? 4 : 1 }} title={`${month.orders} orders · ${formatMoney(month.value)}`} />
                  <span className="text-[10px] text-muted">{new Date(`${month.month}-01T00:00:00`).toLocaleDateString('en-US', { month: 'short' })}</span>
                </div>
              ))}
            </div>
          </section>

          <section className={panelClass}>
            <h2 className="border-b border-line p-5 text-sm font-bold">Product-wise orders</h2>
            {!data.products.length ? <EmptyRow icon={Boxes} title="No products yet" /> : (
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-xs">
                  <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-5 py-3 font-bold">Rank</th>
                      <th className="px-3 py-3 font-bold">Product</th>
                      <th className="px-3 py-3 text-right font-bold">Times ordered</th>
                      <th className="px-3 py-3 text-right font-bold">Units</th>
                      <th className="px-3 py-3 font-bold">Demand</th>
                      <th className="px-3 py-3 text-right font-bold">Value</th>
                      <th className="px-3 py-3 font-bold">Ordered by</th>
                      <th className="px-3 py-3 font-bold">Last ordered</th>
                      <th className="px-5 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.products.map((row) => (
                      <tr key={row.key} className={row.timesOrdered ? 'align-top' : 'bg-page/60 align-top'}>
                        <td className="px-5 py-3"><RankBadge rank={row.demandRank} /></td>
                        <td className="px-3 py-3">
                          {row.supplierProductId ? (
                            <Link to={`/supplier/orders?product=${row.supplierProductId}`} className="font-semibold text-ink hover:text-olive">{row.name}</Link>
                          ) : <span className="font-semibold">{row.name}</span>}
                          <span className="block text-[11px] text-muted">{row.sku ? `SKU ${row.sku}` : 'Catalog item'}</span>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold">{row.timesOrdered}</td>
                        <td className="px-3 py-3 text-right">{row.quantityOrdered}</td>
                        <td className="px-3 py-3"><DemandBar share={row.demandShare} /></td>
                        <td className="px-3 py-3 text-right">{formatMoney(row.orderValue)}</td>
                        <td className="px-3 py-3"><BoughtBy row={row} /></td>
                        <td className="px-3 py-3">{row.lastOrderedAt ? formatDay(row.lastOrderedAt) : <span className="text-muted">Never</span>}</td>
                        <td className="px-5 py-3">{row.status === 'catalog' ? <span className="text-muted">—</span> : <StatusPill status={row.status} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section id="buyers" className={`${panelClass} scroll-mt-24`}>
            <div className="border-b border-line p-5">
              <h2 className="text-[15px] font-semibold">Who orders from you</h2>
              <p className="mt-1 text-xs text-muted">
                Your direct buyers: LUXORA and Store Owners. Marketplace customers&apos; details are never shown here.
              </p>
            </div>
            {!data.buyers?.length ? (
              <EmptyRow icon={Users} title="No buyers yet" text={from || to ? 'No orders in this period.' : 'Buyers appear here after their first order.'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-xs">
                  <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-5 py-3 font-bold">Buyer</th>
                      <th className="px-3 py-3 text-right font-bold">Orders</th>
                      <th className="px-3 py-3 text-right font-bold">Units</th>
                      <th className="px-3 py-3 text-right font-bold">Value</th>
                      <th className="px-3 py-3 font-bold">Buys most</th>
                      <th className="px-3 py-3 font-bold">Last order</th>
                      <th className="px-5 py-3"><span className="sr-only">Orders</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.buyers.map((buyer) => (
                      <tr key={buyer.key} className="align-top">
                        <td className="max-w-[220px] px-5 py-3"><BuyerCell buyer={buyerForCell(buyer)} /></td>
                        <td className="px-3 py-3 text-right font-semibold">{buyer.orders}</td>
                        <td className="px-3 py-3 text-right">{buyer.units}</td>
                        <td className="px-3 py-3 text-right">{formatMoney(buyer.value)}</td>
                        <td className="px-3 py-3">
                          {buyer.products.map((product) => (
                            <span key={product.name} className="block max-w-[220px] truncate">
                              {product.name} <span className="text-muted">· {product.quantity}</span>
                            </span>
                          ))}
                          {buyer.productCount > buyer.products.length && (
                            <span className="block text-[11px] text-muted">+{buyer.productCount - buyer.products.length} more products</span>
                          )}
                        </td>
                        <td className="px-3 py-3">{buyer.lastOrderedAt ? formatDay(buyer.lastOrderedAt) : '—'}</td>
                        <td className="px-5 py-3 text-right">
                          {buyer.filter ? (
                            <Link to={buyerOrdersLink(buyer)} className="inline-flex items-center gap-1 font-semibold text-olive hover:underline">
                              Orders <ArrowRight size={13} />
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {data.noOrderProducts.length > 0 && (
            <section className={`${panelClass} p-5`}>
              <h2 className="text-[15px] font-semibold">Products without orders{from || to ? ' in this period' : ''}</h2>
              <p className="mt-1 text-xs text-muted">Consider adjusting price, stock or minimum order quantity.</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {data.noOrderProducts.map((row) => (
                  <li key={row.key} className="rounded-full border border-line px-3 py-1.5 text-xs">{row.name} <span className="text-muted">· {row.availableQuantity ?? 0} available</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}

/* ------------------------------ Supply products ---------------------------- */

const emptyProduct = { name: '', sku: '', category: '', description: '', images: '', unitPrice: '', availableQuantity: '', minOrderQuantity: '1' };

function ProductForm({ initial, categories, onCancel, onSaved }) {
  const [form, setForm] = useState(() =>
    initial
      ? { ...initial, images: (initial.images || []).join('\n'), unitPrice: String(initial.unitPrice), availableQuantity: String(initial.availableQuantity), minOrderQuantity: String(initial.minOrderQuantity) }
      : { ...emptyProduct },
  );
  // Categories this supplier may pick (approved ones plus its own pending ones), for the 3-level picker.
  const pickable = useMemo(
    () =>
      categories
        .filter((c) => c.usable || c.slug === form.category)
        .map((c) => ({ ...c, name: c.approvalStatus === 'pending' ? `${c.name} (awaiting approval)` : c.name })),
    [categories, form.category],
  );
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const images = form.images.split(/[\n,]/).map((value) => value.trim()).filter(Boolean);
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Please enter the product name.';
    if (!form.sku.trim()) next.sku = 'Please enter a SKU.';
    if (!form.category) next.category = 'Please choose a category, down to the last level.';
    if (!(Number(form.unitPrice) > 0)) next.unitPrice = 'Enter a price greater than 0.';
    if (!initial && !/^\d+$/.test(form.availableQuantity)) next.availableQuantity = 'Enter a whole quantity.';
    if (!/^\d+$/.test(form.minOrderQuantity) || Number(form.minOrderQuantity) < 1) next.minOrderQuantity = 'Enter 1 or more.';
    if (images.length > 6) next.images = 'Add up to 6 images.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category,
      description: form.description.trim(),
      images,
      unitPrice: Number(form.unitPrice),
      minOrderQuantity: Number(form.minOrderQuantity),
      ...(initial ? {} : { availableQuantity: Number(form.availableQuantity) }),
    };
    try {
      const result = initial ? await supplierProducts.update(initial.id, payload) : await supplierProducts.create(payload);
      onSaved(result.message);
    } catch (err) {
      setErrors(err.fields || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, input) => (
    <label className="block text-xs font-semibold text-ink">
      {label}
      <span className="mt-1 block">{input}</span>
      {errors[key] && <span className="mt-1 block font-normal text-red-700">{errors[key]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} className={`${panelClass} space-y-4 p-5`}>
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">{initial ? `Edit ${initial.name}` : 'Add a supply product'}</h2>
        <button type="button" onClick={onCancel} aria-label="Close form" className="rounded-lg p-1.5 text-muted hover:bg-sand hover:text-ink"><X size={18} /></button>
      </div>
      {initial?.status === 'approved' && <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">Changing the name, category or description sends the product back for LUXORA review. Price and images don’t.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {field('name', 'Product name', <input value={form.name} onChange={set('name')} maxLength={120} className={inputClass} />)}
        {field('sku', 'SKU', <input value={form.sku} onChange={set('sku')} maxLength={60} className={inputClass} placeholder="e.g. VS-OLIVE-01" />)}
        <div className="md:col-span-2">
          <span className="block text-xs font-semibold text-ink">Category</span>
          <div className="mt-1">
            <CategoryPicker
              idPrefix="supply-category"
              categories={pickable}
              value={form.category}
              onChange={(slug) => setForm((current) => ({ ...current, category: slug }))}
              labelClassName="mb-1 block text-[11px] font-medium text-muted"
              selectClassName={inputClass}
            />
          </div>
          {errors.category && <span className="mt-1 block text-xs text-red-700">{errors.category}</span>}
        </div>
        {field('unitPrice', 'Supply price per unit (USD)', <input value={form.unitPrice} onChange={set('unitPrice')} inputMode="decimal" className={inputClass} />)}
        {!initial && field('availableQuantity', 'Available quantity', <input value={form.availableQuantity} onChange={set('availableQuantity')} inputMode="numeric" className={inputClass} />)}
        {field('minOrderQuantity', 'Minimum order quantity', <input value={form.minOrderQuantity} onChange={set('minOrderQuantity')} inputMode="numeric" className={inputClass} />)}
      </div>
      {field('description', 'Description', <textarea value={form.description} onChange={set('description')} rows={3} maxLength={2000} className={inputClass} />)}
      {field('images', 'Image addresses (one per line, up to 6)', <textarea value={form.images} onChange={set('images')} rows={2} className={inputClass} placeholder="/images/product-19.jpg" />)}
      {error && <ErrorBox message={error} />}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving…' : initial ? 'Save changes' : 'Submit for review'}</button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>Cancel</button>
      </div>
    </form>
  );
}

function StockEditor({ product, onSaved }) {
  const [value, setValue] = useState(String(product.availableQuantity));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = value !== String(product.availableQuantity);

  const save = async () => {
    if (!/^\d+$/.test(value)) return setError('Whole number');
    setBusy(true);
    setError('');
    try {
      const result = await supplierProducts.setStock(product.id, Number(value), product.availableQuantity);
      onSaved(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col">
      <span className="flex items-center gap-1">
        <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="numeric" aria-label={`Available quantity for ${product.name}`} className="w-20 rounded-lg border border-line px-2 py-1.5 text-xs" />
        {changed && <button type="button" disabled={busy} onClick={save} className="rounded-md bg-gold px-2 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50">Save</button>}
      </span>
      {error && <span className="mt-1 max-w-[180px] whitespace-normal text-[10.5px] text-red-700">{error}</span>}
    </span>
  );
}

export function SupplierCatalog() {
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: categoryData } = useApiData(() => supplierCategories.list(), JSON.stringify([]));
  const { data, loading, error, reload } = useApiData(() => supplierProducts.list({ status, search: debounced.trim(), page, limit: 15 }), JSON.stringify([status, debounced, page]));
  const categories = categoryData?.categories || [];
  const counts = data?.counts || {};

  const toggle = async (product) => {
    setActionError('');
    try {
      const result = await supplierProducts.setStatus(product.id, product.status === 'inactive' ? 'approved' : 'inactive');
      setNotice(result.message);
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <>
      <PageHeading eyebrow="CATALOG" title="My Products" description="What you supply to LUXORA and its Store Owners. New products and key changes are reviewed by LUXORA before Store Owners can order them.">
        <Link to="/supplier/categories" className={secondaryButtonClass}><FolderPlus size={16} /> Categories</Link>
        <button type="button" onClick={() => setEditing('new')} className={primaryButtonClass}><Plus size={16} /> Add product</button>
      </PageHeading>

      <div className="space-y-4">
        <Notice>{notice}</Notice>
        {actionError && <ErrorBox message={actionError} />}
        {editing && (
          <ProductForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? null : editing}
            categories={categories}
            onCancel={() => setEditing(null)}
            onSaved={(message) => { setEditing(null); setNotice(message); reload(); }}
          />
        )}

        <section className={panelClass}>
          <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'approved', 'rejected', 'inactive'].map((tab) => (
                <button key={tab} type="button" onClick={() => { setStatus(tab); setPage(1); }} className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${status === tab ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink'}`}>
                  {tab === 'approved' ? 'Active' : tab}
                  {tab !== 'all' && <span className="ml-1.5 opacity-70">{counts[tab] || 0}</span>}
                </button>
              ))}
            </div>
            <div className="relative lg:w-72">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name or SKU" className={`${inputClass} pl-9`} aria-label="Search products" />
            </div>
          </div>

          {error ? <div className="p-5"><ErrorBox message={error} retry={reload} /></div> : loading && !data ? <Loading /> : !data.products.length ? (
            <EmptyRow icon={Boxes} title="No products yet" text="Add the products you can supply. LUXORA reviews each one." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs">
                <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-5 py-3 font-bold">Product</th>
                    <th className="px-3 py-3 font-bold">Category</th>
                    <th className="px-3 py-3 text-right font-bold">Price</th>
                    <th className="px-3 py-3 font-bold">Available</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.products.map((product) => (
                    <tr key={product.id} className="align-top">
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand">
                            {product.images?.[0] ? <img src={product.images[0]} alt="" className="h-full w-full object-cover" /> : <Package size={16} className="text-olive" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[220px] truncate font-semibold text-ink">{product.name}</span>
                            <span className="block text-[11px] text-muted">SKU {product.sku} · min {product.minOrderQuantity}</span>
                            {product.catalogProduct && <span className="block text-[11px] text-green-700">In LUXORA catalog: {product.catalogProduct.name}</span>}
                            {product.reviewNote && <span className="block max-w-[260px] whitespace-normal text-[11px] text-amber-700">LUXORA: {product.reviewNote}</span>}
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block font-medium">{product.categoryName}</span>
                        {product.categoryStatus !== 'active' && <span className="block text-[11px] capitalize text-amber-700">Category {product.categoryStatus}</span>}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold">{formatMoney(product.unitPrice)}</td>
                      <td className="px-3 py-3"><StockEditor key={`${product.id}-${product.availableQuantity}`} product={product} onSaved={(message) => { setNotice(message); reload(); }} /></td>
                      <td className="px-3 py-3"><StatusPill status={product.status === 'approved' ? 'active' : product.status} /></td>
                      <td className="px-5 py-3">
                        <span className="flex justify-end gap-1.5">
                          <Link to={`/supplier/orders?product=${product.id}`} className="rounded-md px-2 py-1.5 font-semibold text-olive hover:bg-orange-50">Orders</Link>
                          <button type="button" onClick={() => setEditing(product)} aria-label={`Edit ${product.name}`} className="rounded-lg p-1.5 text-muted hover:bg-sand hover:text-ink"><Pencil size={15} /></button>
                          {['approved', 'inactive'].includes(product.status) && (
                            <button type="button" onClick={() => toggle(product)} className="rounded-md border border-line px-2 py-1.5 font-semibold hover:border-gold">
                              {product.status === 'inactive' ? 'Reactivate' : 'Deactivate'}
                            </button>
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data && <Pager page={page} totalPages={data.pagination?.totalPages} total={data.pagination?.total} onChange={setPage} />}
        </section>
      </div>
    </>
  );
}

/* --------------------------------- Categories ------------------------------ */

/** Categories in tree order: [{ category, depth }] (parents first, children indented below). */
function categoryRows(categories) {
  const ids = new Set(categories.map((category) => category.id));
  const kids = new Map();
  for (const category of categories) {
    const key = category.parentId && ids.has(category.parentId) ? category.parentId : '';
    if (!kids.has(key)) kids.set(key, []);
    kids.get(key).push(category);
  }
  const rows = [];
  const walk = (key, depth) => {
    for (const category of kids.get(key) || []) {
      rows.push({ category, depth });
      if (depth < 4) walk(category.id, depth + 1);
    }
  };
  walk('', 0);
  return rows;
}

export function SupplierCategoriesPage() {
  const { data, loading, error, reload } = useApiData(() => supplierCategories.list(), JSON.stringify([]));
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parent, setParent] = useState(''); // id of the category the new one goes under ('' = top level)
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  const startEdit = (category) => {
    setEditing(category);
    setName(category.name);
    setDescription(category.description || '');
    setParent(category.parentId || '');
    setFormError('');
  };

  const reset = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setParent('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (name.trim().length < 2) return setFormError('Please enter a category name (at least 2 characters).');
    setSaving(true);
    setFormError('');
    try {
      const payload = { name: name.trim(), description: description.trim() };
      const result = editing
        ? await supplierCategories.update(editing.id, payload)
        : await supplierCategories.create({ ...payload, parent: parent || null });
      setNotice(result.message);
      reset();
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const categories = data?.categories || [];
  const maxDepth = data?.maxDepth || 3;
  const mine = categories.filter((category) => category.mine);
  const available = categories.filter((category) => !category.mine);
  const parentOptions = categories
    .filter((category) => category.canHaveChildren && category.status === 'active')
    .sort((a, b) => (a.path || a.name).localeCompare(b.path || b.name));
  const tree = categoryRows(available);

  return (
    <>
      <PageHeading eyebrow="CATALOG" title="Categories" description="Pick an existing category for your products, or propose a new one. New categories are reviewed by LUXORA; you can already use them for your own products while they wait." />
      <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <form onSubmit={submit} className={`${panelClass} h-fit space-y-4 p-5`}>
          <h2 className="text-[15px] font-semibold">{editing ? `Edit “${editing.name}”` : 'Propose a new category'}</h2>
          <label className="block text-xs font-semibold">
            Goes under <span className="font-normal text-muted">(optional)</span>
            <select value={parent} onChange={(e) => setParent(e.target.value)} disabled={Boolean(editing)} className={`${inputClass} mt-1 disabled:opacity-70`}>
              <option value="">Nothing — a new main category</option>
              {parentOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.path || category.name}
                  {category.approvalStatus === 'pending' ? ' (awaiting approval)' : ''}
                </option>
              ))}
            </select>
            <span className="mt-1 block font-normal text-muted">
              {editing
                ? 'The place of a submitted category can’t be changed. Ask LUXORA if it should move.'
                : `Categories go up to ${maxDepth} levels deep, e.g. Furniture › Living Room › Sofas.`}
            </span>
          </label>
          <label className="block text-xs font-semibold">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${inputClass} mt-1`} placeholder="e.g. Lighting" />
          </label>
          <label className="block text-xs font-semibold">
            Description <span className="font-normal text-muted">(optional)</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={3} className={`${inputClass} mt-1`} />
          </label>
          {formError && <ErrorBox message={formError} />}
          <Notice>{notice}</Notice>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving…' : editing ? 'Save and resubmit' : 'Submit category'}</button>
            {editing && <button type="button" onClick={reset} className={secondaryButtonClass}>Cancel</button>}
          </div>
        </form>

        <div className="space-y-5">
          {error ? <ErrorBox message={error} retry={reload} /> : loading && !data ? <Loading /> : (
            <>
              <section className={panelClass}>
                <h2 className="border-b border-line p-5 text-sm font-bold">My submissions</h2>
                {!mine.length ? <EmptyRow icon={FolderPlus} title="You haven’t proposed any categories" /> : (
                  <ul className="divide-y divide-line">
                    {mine.map((category) => (
                      <li key={category.id} className="flex items-start justify-between gap-3 px-5 py-3">
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold">{category.name}</span>
                          {category.level > 1 && <span className="block text-xs text-muted">{category.path}</span>}
                          {category.description && <span className="block text-xs text-muted">{category.description}</span>}
                          {category.rejectionReason && <span className="block text-xs text-red-700">Rejected: {category.rejectionReason}</span>}
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <StatusPill status={category.status === 'inactive' ? 'inactive' : category.approvalStatus} />
                          {category.canEdit && <button type="button" onClick={() => startEdit(category)} aria-label={`Edit ${category.name}`} className="rounded-lg p-1.5 text-muted hover:bg-sand"><Pencil size={14} /></button>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className={panelClass}>
                <h2 className="border-b border-line p-5 text-sm font-bold">Available categories</h2>
                {!tree.length ? <EmptyRow icon={FolderPlus} title="No categories yet" /> : (
                  <ul className="divide-y divide-line">
                    {tree.map(({ category, depth }) => (
                      <li
                        key={category.id}
                        className="flex items-center justify-between gap-3 py-2.5 pr-5 text-sm"
                        style={{ paddingLeft: `${20 + depth * 20}px` }}
                        title={category.description}
                      >
                        <span className={depth ? 'text-ink' : 'font-semibold text-ink'}>
                          {depth > 0 && <span className="mr-1.5 text-muted" aria-hidden="true">↳</span>}
                          {category.name}
                        </span>
                        {category.hasChildren ? (
                          <span className="shrink-0 text-[11px] text-muted">has sub-categories</span>
                        ) : (
                          <span className="shrink-0 text-[11px] font-medium text-olive">usable for products</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ------------------------------ Marketplace demand ------------------------- */

const VISIBILITY_TEXT = {
  none: 'LUXORA does not share customer details with suppliers. You see order counts only.',
  city: 'LUXORA shares the city and country of customers, nothing else.',
  shipping: 'LUXORA shares the recipient name and shipping address for delivery planning. Email, phone and payment details are never shared.',
};

export function SupplierDemand() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data, loading, error, reload } = useApiData(() => supplierOrders.demand({ from, to }), JSON.stringify([from, to]));

  return (
    <>
      <PageHeading eyebrow="MARKETPLACE" title="Customer Demand" description="How often LUXORA customers buy the catalog products you supply. These are marketplace sales by LUXORA and its Store Owners, not orders placed with you.">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${inputClass} sm:w-44`} aria-label="From date" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputClass} sm:w-44`} aria-label="To date" />
      </PageHeading>
      {error ? <ErrorBox message={error} retry={reload} /> : loading && !data ? <Loading /> : (
        <div className="space-y-5">
          <p className="flex items-start gap-2 rounded-lg border border-line bg-card p-3 text-xs text-muted">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-olive" /> {VISIBILITY_TEXT[data.visibility]}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <StatTile title="Customer orders" value={data.totals.orders} icon={Package} />
            <StatTile title="Units bought" value={data.totals.units} icon={BarChart3} />
          </div>
          <section className={panelClass}>
            <h2 className="border-b border-line p-5 text-sm font-bold">Demand by product</h2>
            {!data.products.length ? <EmptyRow icon={Boxes} title="No catalog-linked products yet" text="Once LUXORA links your products to its catalog, customer demand appears here." /> : (
              <ul className="divide-y divide-line">
                {data.products.map((product) => (
                  <li key={product.catalogProductId} className="flex items-center gap-3 px-5 py-3 text-sm">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand">{product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : <Package size={14} />}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{product.name}</span><span className="text-xs text-muted">Last ordered {product.lastOrderedAt ? formatDay(product.lastOrderedAt) : 'never'}</span></span>
                    <span className="text-right text-xs"><span className="block text-sm font-semibold">{product.units} units</span>{product.orders} orders</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {data.recent.length > 0 && (
            <section className={panelClass}>
              <h2 className="border-b border-line p-5 text-sm font-bold">Recent customer orders</h2>
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-xs">
                  <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-5 py-3 font-bold">Date</th>
                      <th className="px-3 py-3 font-bold">Product</th>
                      <th className="px-3 py-3 text-right font-bold">Qty</th>
                      <th className="px-3 py-3 font-bold">Sold by</th>
                      {data.visibility !== 'none' && <th className="px-3 py-3 font-bold">Customer location</th>}
                      {data.visibility === 'shipping' && <th className="px-5 py-3 font-bold">Ship to</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.recent.map((row, index) => (
                      <tr key={`${row.orderNumber}-${index}`}>
                        <td className="px-5 py-3">{formatDay(row.orderDate)}</td>
                        <td className="px-3 py-3 font-medium">{row.product}</td>
                        <td className="px-3 py-3 text-right">{row.quantity}</td>
                        <td className="px-3 py-3">{row.soldBy}</td>
                        {data.visibility !== 'none' && <td className="px-3 py-3">{[row.customer?.city, row.customer?.country].filter(Boolean).join(', ') || '—'}</td>}
                        {data.visibility === 'shipping' && <td className="whitespace-normal px-5 py-3">{row.customer?.name}<span className="block text-muted">{row.customer?.address}</span></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}