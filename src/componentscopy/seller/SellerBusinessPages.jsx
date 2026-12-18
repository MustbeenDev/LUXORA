/**
 * Store Owner Portal — dashboard, own orders (with status updates), earnings & payouts,
 * buying stock from suppliers, and the store profile. Everything is loaded from
 * /api/seller/*, which the server scopes to the signed-in Store Owner.
 */
import { useEffect, useMemo, useState } from 'react';
import { useApiData } from '../../hooks/useApiData';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  LoaderCircle,
  Minus,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { formatDay, formatMoney, sellerApi, statusLabel } from '../../services/marketplaceApi';
import { AdminPageHeader, StatCard } from '../admin/AdminUI';
import { adminButton } from '../admin/adminStyles';

// Same styles as the admin panel (componentscopy/admin/AdminUI.jsx + adminStyles.js).
export const inputClass =
  'w-full rounded-md border border-line bg-card px-3 py-2.5 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';
const primaryButton = adminButton.primary;
const secondaryButton = adminButton.secondary;
const panel = 'overflow-hidden rounded-lg border border-line bg-card';

const PILL = {
  pending: 'bg-amber-50 text-amber-700',
  unpaid: 'bg-orange-50 text-orange-700',
  partial: 'bg-amber-50 text-amber-700',
  processing: 'bg-indigo-50 text-indigo-700',
  shipped: 'bg-sky-50 text-sky-700',
  out_for_delivery: 'bg-sky-50 text-sky-700',
  delivered: 'bg-green-50 text-green-700',
  paid: 'bg-green-50 text-green-700',
  cleared: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-700',
  refunded: 'bg-stone-100 text-stone-600',
  void: 'bg-stone-100 text-stone-600',
  pending_payment: 'bg-orange-50 text-orange-700',
};

export function Pill({ status }) {
  const value = String(status || 'pending');
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${PILL[value] || 'bg-stone-100 text-stone-600'}`}>
      {statusLabel(value)}
    </span>
  );
}

/** Admin page heading. */
function Heading({ title, description, children }) {
  return <AdminPageHeader title={title} description={description} actions={children} />;
}

/** Admin stat card (optionally a link). */
function Tile({ label, value, note, icon, to }) {
  const body = <StatCard label={label} value={value} hint={note} icon={icon} />;
  return to ? <Link to={to} className="block h-full transition-colors [&>div]:h-full [&>div]:hover:border-gold">{body}</Link> : body;
}

function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted" role="status">
      <LoaderCircle className="h-5 w-5 animate-spin" /> {label}
    </div>
  );
}

function Problem({ message, retry }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
      <span className="flex items-center gap-2"><AlertCircle size={16} /> {message || 'Something went wrong.'}</span>
      {retry && <button type="button" onClick={retry} className="inline-flex items-center gap-1.5 font-semibold underline"><RefreshCw size={14} /> Try again</button>}
    </div>
  );
}

function Done({ children }) {
  return children ? <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800" role="status">{children}</div> : null;
}

/** Admin empty state (smaller title, it sits inside panels). */
function Empty({ icon: Icon = Package, title, text, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sand">
        <Icon className="h-6 w-6 text-ink" strokeWidth={1.5} />
      </span>
      <h3 className="mt-4 font-serif text-[20px] text-ink">{title}</h3>
      {text && <p className="mt-1.5 max-w-sm text-[13.5px] text-muted">{text}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

function Pages({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-line p-4 text-sm text-muted">
      <span>Page {page} of {totalPages}</span>
      <span className="flex gap-2">
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-line disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-line disabled:opacity-40">
          <ChevronRight className="h-4 w-4" />
        </button>
      </span>
    </div>
  );
}

/* -------------------------------- Dashboard -------------------------------- */

export function SellerDashboard() {
  const { data, loading, error, reload } = useApiData(() => sellerApi.dashboard(), JSON.stringify([]));
  if (loading) return <Spinner label="Loading dashboard…" />;
  if (error) return <Problem message={error} retry={reload} />;

  const s = data.summary;
  return (
    <div className="space-y-6">
      <Heading title="Dashboard" description="Your store at a glance — figures come from your own orders, listings and payouts.">
        <Link to="/seller/orders" className={primaryButton}>My orders <ArrowRight size={16} /></Link>
      </Heading>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Active listings" value={s.activeListings} note={`${s.pendingListings} awaiting approval · ${s.lowStockListings} low stock`} icon={Package} to="/seller/listings" />
        <Tile label="Total orders" value={s.totalOrders} note={`${s.pendingOrders} to process`} icon={ShoppingBag} to="/seller/orders" />
        <Tile label="Sales" value={formatMoney(s.totalSales)} note={`${formatMoney(s.revenue)} received from customers`} icon={Store} />
        <Tile label="Balance to be paid" value={formatMoney(s.balance)} note={`${formatMoney(s.pendingEarnings)} pending delivery`} icon={Wallet} to="/seller/earnings" />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Tile label="To process" value={s.pendingOrders} icon={Clock} to="/seller/orders?status=pending" />
        <Tile label="Shipped" value={s.shippedOrders} icon={Truck} to="/seller/orders?status=shipped" />
        <Tile label="Delivered" value={s.deliveredOrders} icon={PackageCheck} to="/seller/orders?status=delivered" />
        <Tile label="Cancelled" value={s.cancelledOrders} icon={XCircle} to="/seller/orders?status=cancelled" />
      </div>

      <section className={panel}>
        <div className="flex items-center justify-between border-b border-line p-5">
          <h3 className="font-bold text-ink">Recent orders</h3>
          <Link to="/seller/orders" className="text-sm font-semibold text-olive">View all</Link>
        </div>
        {!data.recentOrders.length ? (
          <Empty icon={ShoppingBag} title="No orders yet" text="When customers buy your listings, their orders appear here." />
        ) : (
          <ul className="divide-y divide-line">
            {data.recentOrders.map((order) => (
              <li key={order.sellerOrderNumber}>
                <Link to={`/seller/orders/${order.orderNumber}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-page/60">
                  <span>
                    <span className="block font-semibold text-ink">{order.sellerOrderNumber}</span>
                    <span className="text-xs text-muted">{formatDay(order.createdAt)} · {order.itemCount} item{order.itemCount === 1 ? '' : 's'}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <Pill status={order.orderStatus === 'cancelled' ? 'cancelled' : order.status} />
                    <span className="font-semibold text-ink">{formatMoney(order.total)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------- Orders --------------------------------- */

const ORDER_TABS = ['all', 'pending', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

export function SellerOrders() {
  const [params, setParams] = useSearchParams();
  const status = ORDER_TABS.includes(params.get('status')) ? params.get('status') : 'all';
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, loading, error, reload } = useApiData(
    () => sellerApi.orders({ status, search: query, from, to, page, limit: 10 }), JSON.stringify([status, query, from, to, page]));

  const choose = (value) => {
    setPage(1);
    setParams(value === 'all' ? {} : { status: value }, { replace: true });
  };

  return (
    <div className="space-y-5">
      <Heading title="My Orders" description="Customer orders for your listings. Open an order to see the shipping details and update its status." />
      <section className={panel}>
        <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-2" role="tablist">
          {ORDER_TABS.map((tab) => (
            <button key={tab} type="button" role="tab" aria-selected={status === tab} onClick={() => choose(tab)} className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold ${status === tab ? 'border-gold text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
              {statusLabel(tab)}
            </button>
          ))}
        </div>
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[1.6fr_1fr_1fr]">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order number, customer or product" className={`${inputClass} pl-9`} aria-label="Search orders" />
          </div>
          <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={inputClass} aria-label="From date" />
          <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className={inputClass} aria-label="To date" />
        </div>
        {error ? <div className="p-4"><Problem message={error} retry={reload} /></div> : loading && !data ? <Spinner /> : !data.orders.length ? (
          <Empty icon={ShoppingBag} title="No orders found" text="Try another status, search or date range." />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-sand/50 text-xs text-muted">
                  <tr>
                    <th className="p-4 font-semibold">Order</th>
                    <th className="p-4 font-semibold">Customer</th>
                    <th className="p-4 font-semibold">Items</th>
                    <th className="p-4 text-right font-semibold">Total</th>
                    <th className="p-4 font-semibold">Payment</th>
                    <th className="p-4 font-semibold">Status</th>
                    <th className="p-4"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.orders.map((order) => {
                    const sub = order.sellerOrder;
                    const units = sub.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
                    return (
                      <tr key={sub.sellerOrderNumber} className="hover:bg-page/60">
                        <td className="p-4">
                          <Link to={`/seller/orders/${order.orderNumber}`} className="font-semibold text-ink hover:text-olive">{sub.sellerOrderNumber}</Link>
                          <span className="block text-xs text-muted">{formatDay(order.createdAt)}</span>
                        </td>
                        <td className="p-4">
                          <span className="block font-medium">{order.customerName || '—'}</span>
                          <span className="text-xs text-muted">{order.shippingAddress?.city}</span>
                        </td>
                        <td className="max-w-[220px] p-4">
                          <span className="block truncate">{sub.items[0]?.name}</span>
                          <span className="text-xs text-muted">{units} unit{units === 1 ? '' : 's'}{sub.items.length > 1 ? ` · ${sub.items.length} products` : ''}</span>
                        </td>
                        <td className="p-4 text-right font-semibold">{formatMoney(sub.totals?.total)}</td>
                        <td className="p-4"><Pill status={sub.paymentStatus} /></td>
                        <td className="p-4"><Pill status={order.orderStatus === 'cancelled' ? 'cancelled' : sub.status} /></td>
                        <td className="p-4 text-right"><Link to={`/seller/orders/${order.orderNumber}`} aria-label={`Open ${sub.sellerOrderNumber}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-olive hover:bg-sand/50"><ArrowRight size={16} /></Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {data.orders.map((order) => (
                <li key={order.sellerOrder.sellerOrderNumber}>
                  <Link to={`/seller/orders/${order.orderNumber}`} className="block space-y-1.5 p-4">
                    <span className="flex justify-between font-semibold"><span>{order.sellerOrder.sellerOrderNumber}</span><span>{formatMoney(order.sellerOrder.totals?.total)}</span></span>
                    <span className="block text-sm text-muted">{order.customerName} · {formatDay(order.createdAt)}</span>
                    <span className="flex gap-2"><Pill status={order.orderStatus === 'cancelled' ? 'cancelled' : order.sellerOrder.status} /><Pill status={order.sellerOrder.paymentStatus} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {data && <Pages page={page} totalPages={data.pagination?.totalPages} onChange={setPage} />}
      </section>
    </div>
  );
}

const NEXT_STATUS = {
  pending: ['processing', 'shipped'],
  unpaid: ['processing', 'shipped'],
  processing: ['shipped'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
};

export function SellerOrderDetail() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const { data, setData, loading, error, reload } = useApiData(() => sellerApi.order(orderNumber), JSON.stringify([orderNumber]));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  if (loading) return <Spinner label="Loading order…" />;
  if (error) return <Problem message={error} retry={reload} />;

  const order = data.order;
  const sub = order.sellerOrder;
  const blocked = order.orderStatus === 'cancelled' || order.orderStatus === 'pending_payment' || order.orderPaymentStatus === 'refunded';
  const next = blocked ? [] : NEXT_STATUS[sub.status] || [];
  const address = order.shippingAddress || {};

  const move = async (status) => {
    setBusy(status);
    setActionError('');
    setNotice('');
    try {
      const result = await sellerApi.updateOrderStatus(order.orderNumber, { status, note: note.trim(), sellerOrderNumber: sub.sellerOrderNumber });
      setData({ order: result.order });
      setNote('');
      setNotice(result.message);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-5">
      <button type="button" onClick={() => navigate('/seller/orders')} className="inline-flex items-center gap-2 text-sm font-semibold text-olive"><ArrowLeft size={16} /> All orders</button>
      <Heading title={sub.sellerOrderNumber} description={`Customer order ${order.orderNumber} · placed ${formatDay(order.createdAt)}`}>
        <Pill status={order.orderStatus === 'cancelled' ? 'cancelled' : sub.status} />
        <Pill status={sub.paymentStatus} />
      </Heading>
      <Done>{notice}</Done>
      {actionError && <Problem message={actionError} />}

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className={panel}>
            <h3 className="border-b border-line p-5 font-bold">Items</h3>
            <ul className="divide-y divide-line">
              {sub.items.map((item, index) => (
                <li key={`${item.sellerListingId}-${index}`} className="flex items-center gap-4 p-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand/50">{item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <Package size={18} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{item.name}</span>
                    <span className="block text-xs text-muted">{item.finishLabel ? `Finish: ${item.finishLabel} · ` : ''}{item.quantity} × {formatMoney(item.price)}</span>
                  </span>
                  <span className="font-semibold">{formatMoney(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line p-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Item subtotal</dt><dd>{formatMoney(sub.totals?.total)}</dd></div>
              {sub.commissionAmount > 0 && <div className="flex justify-between"><dt className="text-muted">LUXORA commission ({sub.commissionRate}%)</dt><dd>−{formatMoney(sub.commissionAmount)}</dd></div>}
              <div className="flex justify-between font-semibold"><dt>Your earnings</dt><dd>{formatMoney(sub.sellerEarnings ?? sub.totals?.total)}</dd></div>
            </dl>
          </section>
        </div>

        <div className="space-y-5">
          <section className={`${panel} p-5`}>
            <h3 className="font-bold">Ship to</h3>
            <p className="mt-2 text-sm leading-6">
              {[address.firstName, address.lastName].filter(Boolean).join(' ')}<br />
              {address.address}{address.apartment ? `, ${address.apartment}` : ''}<br />
              {[address.city, address.province, address.postalCode].filter(Boolean).join(', ')}<br />
              {address.country}
            </p>
            <p className="mt-2 text-sm text-muted">{order.contact?.phone}{order.contact?.email ? ` · ${order.contact.email}` : ''}</p>
            <p className="mt-2 text-xs text-muted">{order.delivery?.label}{order.delivery?.eta ? ` · ${order.delivery.eta}` : ''} · {order.payment?.label}</p>
            <p className="mt-3 text-[11px] text-muted">Use these details only to deliver this order.</p>
          </section>

          <section className={`${panel} p-5`}>
            <h3 className="font-bold">Update status</h3>
            {blocked ? (
              <p className="mt-2 text-sm text-muted">
                {order.orderStatus === 'pending_payment' ? 'Waiting for the customer’s online payment.' : 'This order is closed.'}
              </p>
            ) : next.length ? (
              <div className="mt-3 space-y-3">
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note, e.g. courier and tracking number" className={inputClass} />
                <div className="flex flex-wrap gap-2">
                  {next.map((status) => (
                    <button key={status} type="button" disabled={Boolean(busy)} onClick={() => move(status)} className={status === 'shipped' ? primaryButton : secondaryButton}>
                      {status === 'delivered' ? <CheckCircle2 size={16} /> : <Truck size={16} />}
                      {busy === status ? 'Saving…' : `Mark ${statusLabel(status).toLowerCase()}`}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted">Cancellations and refunds are handled by LUXORA. Contact support if a customer asks to cancel.</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">No further updates needed.</p>
            )}
            <ol className="mt-5 space-y-3 border-l-2 border-line pl-4">
              {(sub.history || []).slice().reverse().map((entry, index) => (
                <li key={index} className="relative text-sm">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white bg-gold" />
                  <span className="font-semibold">{statusLabel(entry.status)}</span>
                  <span className="ml-2 text-xs text-muted">{formatDay(entry.at)}</span>
                  {entry.note && <p className="text-xs text-muted">{entry.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- Earnings -------------------------------- */

export function SellerEarnings() {
  const { data, loading, error, reload } = useApiData(() => sellerApi.earnings(), JSON.stringify([]));
  if (loading) return <Spinner label="Loading earnings…" />;
  if (error) return <Problem message={error} retry={reload} />;
  const s = data.summary;

  return (
    <div className="space-y-5">
      <Heading title="Earnings & Payouts" description="Earnings clear when an order is delivered and paid. LUXORA pays out cleared earnings and records each payout here." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Gross sales" value={formatMoney(s.grossSales)} note={`Commission ${formatMoney(s.commission)}`} icon={Store} />
        <Tile label="Cleared earnings" value={formatMoney(s.clearedEarnings)} note={`${s.clearedOrders} delivered & paid orders`} icon={CheckCircle2} />
        <Tile label="Pending earnings" value={formatMoney(s.pendingEarnings)} note={`${s.pendingOrders} orders in progress`} icon={Clock} />
        <Tile label="Balance to be paid" value={formatMoney(s.balance)} note={`${formatMoney(s.paidOut)} paid out so far`} icon={Wallet} />
      </div>
      {s.balance < 0 && (
        <Problem message={`Your balance is negative because a refunded order had already been paid out. ${formatMoney(-s.balance)} will be deducted from future earnings.`} />
      )}

      <section className={panel}>
        <h3 className="border-b border-line p-5 font-bold">Payouts</h3>
        {!data.payouts.length ? <Empty icon={Banknote} title="No payouts yet" /> : (
          <ul className="divide-y divide-line">
            {data.payouts.map((payout) => (
              <li key={payout.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span><span className="block font-semibold">{payout.payoutNumber}</span><span className="text-xs capitalize text-muted">{formatDay(payout.paidAt)} · {payout.method}{payout.reference ? ` · ${payout.reference}` : ''}</span></span>
                <span className="font-semibold">{formatMoney(payout.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={panel}>
        <h3 className="border-b border-line p-5 font-bold">Order settlements</h3>
        {!data.lines.length ? <Empty icon={ShoppingBag} title="No orders yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-sand/50 text-xs text-muted">
                <tr><th className="p-3 pl-5 font-semibold">Order</th><th className="p-3 text-right font-semibold">Subtotal</th><th className="p-3 text-right font-semibold">Commission</th><th className="p-3 text-right font-semibold">Earnings</th><th className="p-3 pr-5 font-semibold">Settlement</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.lines.map((line) => (
                  <tr key={line.sellerOrderNumber}>
                    <td className="p-3 pl-5"><Link to={`/seller/orders/${line.orderNumber}`} className="font-semibold hover:text-olive">{line.sellerOrderNumber}</Link><span className="block text-xs text-muted">{formatDay(line.createdAt)}</span></td>
                    <td className="p-3 text-right">{formatMoney(line.subtotal)}</td>
                    <td className="p-3 text-right">{line.commissionAmount ? `−${formatMoney(line.commissionAmount)}` : '—'}</td>
                    <td className="p-3 text-right font-semibold">{formatMoney(line.sellerEarnings)}</td>
                    <td className="p-3 pr-5"><Pill status={line.settlement} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/* ------------------------- Buying from suppliers --------------------------- */

function SupplyCatalog({ onOrdered }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState({ supplierId: '', lines: {} });
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, loading, error: loadError, reload } = useApiData(() => sellerApi.supplyCatalog({ search: query, limit: 48 }), JSON.stringify([query]));
  const products = useMemo(() => data?.products || [], [data]);
  const byId = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const lines = Object.entries(cart.lines).filter(([, qty]) => qty > 0);
  const total = lines.reduce((sum, [id, qty]) => sum + (byId.get(id)?.unitPrice || 0) * qty, 0);

  const setQty = (product, qty) => {
    setError('');
    if (cart.supplierId && cart.supplierId !== product.supplier.id && lines.length) {
      setError('One purchase order can only contain products from one supplier. Place this order first, or clear it.');
      return;
    }
    const value = Math.max(0, Math.min(product.availableQuantity, qty));
    setCart((current) => ({ supplierId: product.supplier.id, lines: { ...current.lines, [product.id]: value } }));
  };

  const submit = async () => {
    for (const [id, qty] of lines) {
      const product = byId.get(id);
      if (product && qty < product.minOrderQuantity) {
        setError(`The minimum order for “${product.name}” is ${product.minOrderQuantity}.`);
        return;
      }
    }
    setBusy(true);
    setError('');
    try {
      const result = await sellerApi.createPurchase({ items: lines.map(([supplierProductId, quantity]) => ({ supplierProductId, quantity })), notes: notes.trim() });
      setCart({ supplierId: '', lines: {} });
      setNotes('');
      reload();
      onOrdered(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <section className={panel}>
        <div className="border-b border-line p-4">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products or SKU" className={`${inputClass} pl-9`} aria-label="Search supplier products" />
          </div>
        </div>
        {loadError ? <div className="p-4"><Problem message={loadError} retry={reload} /></div> : loading && !data ? <Spinner /> : !products.length ? (
          <Empty icon={Boxes} title="No supplier products available" text="Approved supplier products linked to the LUXORA catalog appear here." />
        ) : (
          <ul className="grid gap-3 p-4 sm:grid-cols-2">
            {products.map((product) => {
              const qty = cart.lines[product.id] || 0;
              return (
                <li key={product.id} className="flex gap-3 rounded-lg border border-line p-3">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand/50">{product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : <Package size={18} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{product.name}</span>
                    <span className="block truncate text-xs text-muted">{product.supplier.name}{product.supplier.city ? ` · ${product.supplier.city}` : ''}</span>
                    <span className="block text-xs text-muted">For catalog: {product.catalogProduct?.name}</span>
                    <span className="mt-1 flex items-center justify-between">
                      <span className="text-sm font-semibold">{formatMoney(product.unitPrice)} <span className="text-xs font-normal text-muted">/ unit</span></span>
                      <span className="text-[11px] text-muted">{product.availableQuantity} avail. · min {product.minOrderQuantity}</span>
                    </span>
                    <span className="mt-2 flex items-center gap-1.5">
                      <button type="button" aria-label="Decrease" onClick={() => setQty(product, qty - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line"><Minus size={14} /></button>
                      <input value={qty} onChange={(e) => setQty(product, Number(e.target.value.replace(/\D/g, '')) || 0)} inputMode="numeric" aria-label={`Quantity of ${product.name}`} className="h-8 w-14 rounded-lg border border-line text-center text-sm" />
                      <button type="button" aria-label="Increase" onClick={() => setQty(product, Math.max(qty + 1, product.minOrderQuantity))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line"><Plus size={14} /></button>
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <aside className={`${panel} h-fit p-5 xl:sticky xl:top-24`}>
        <h3 className="flex items-center gap-2 font-bold"><ShoppingCart size={18} /> Purchase order</h3>
        {!lines.length ? <p className="mt-3 text-sm text-muted">Choose quantities to build an order for one supplier.</p> : (
          <>
            <p className="mt-1 text-xs text-muted">Supplier: {byId.get(lines[0][0])?.supplier.name}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {lines.map(([id, qty]) => (
                <li key={id} className="flex justify-between gap-2"><span className="truncate">{qty} × {byId.get(id)?.name}</span><span className="font-medium">{formatMoney((byId.get(id)?.unitPrice || 0) * qty)}</span></li>
              ))}
            </ul>
            <p className="mt-3 flex justify-between border-t border-line pt-3 font-semibold"><span>Total</span><span>{formatMoney(total)}</span></p>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={1000} placeholder="Note for the supplier (optional)" className={`${inputClass} mt-3`} />
            <p className="mt-2 text-[11px] text-muted">Your store name and business contact details are shared with this supplier so they can deliver.</p>
          </>
        )}
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" disabled={!lines.length || busy} onClick={submit} className={`${primaryButton} flex-1`}>{busy ? 'Sending…' : 'Send purchase order'}</button>
          {lines.length > 0 && <button type="button" onClick={() => setCart({ supplierId: '', lines: {} })} aria-label="Clear order" className={secondaryButton}><X size={16} /></button>}
        </div>
      </aside>
    </div>
  );
}

function PurchaseRow({ purchase, onChanged }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('bank');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const act = async (kind, action) => {
    setBusy(kind);
    setError('');
    try {
      const result = await action();
      onChanged(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const pay = () => {
    const value = Number(amount);
    if (!(value > 0)) return setError('Enter a payment amount.');
    if (value > purchase.balanceDue + 0.001) return setError('That is more than the balance due.');
    return act('pay', () => sellerApi.payPurchase(purchase.id, { amount: value, paymentMethod: method, referenceNumber: reference.trim() }));
  };

  return (
    <li>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-page/60" aria-expanded={open}>
        <span>
          <span className="block font-semibold">{purchase.purchaseNumber}</span>
          <span className="text-xs text-muted">{purchase.supplierName} · {formatDay(purchase.orderDate)} · {purchase.items.reduce((s, i) => s + i.quantity, 0)} units</span>
        </span>
        <span className="flex items-center gap-2">
          <Pill status={purchase.fulfillmentStatus} />
          <Pill status={purchase.paymentStatus} />
          <span className="font-semibold">{formatMoney(purchase.total)}</span>
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line bg-page/60 p-5 text-sm">
          <ul className="space-y-1">
            {purchase.items.map((item, index) => (
              <li key={index} className="flex justify-between"><span>{item.quantity} × {item.productName} <span className="text-xs text-muted">({item.sku})</span></span><span>{formatMoney(item.lineTotal)}</span></li>
            ))}
          </ul>
          <p className="text-xs text-muted">Paid {formatMoney(purchase.amountPaid)} · Balance {formatMoney(purchase.balanceDue)}</p>
          <ol className="flex flex-wrap gap-2 text-xs">
            {purchase.fulfillmentHistory.map((entry, index) => (
              <li key={index} className="rounded-full bg-card px-2.5 py-1 ring-1 ring-line">{statusLabel(entry.status)} · {formatDay(entry.at)}{entry.note ? ` · ${entry.note}` : ''}</li>
            ))}
          </ol>
          {error && <p className="text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {purchase.fulfillmentStatus === 'shipped' && (
              <button type="button" disabled={Boolean(busy)} onClick={() => act('receive', () => sellerApi.receivePurchase(purchase.id))} className={primaryButton}>
                <PackageCheck size={16} /> {busy === 'receive' ? 'Receiving…' : 'Confirm goods received'}
              </button>
            )}
            {purchase.fulfillmentStatus === 'pending' && purchase.amountPaid === 0 && (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => window.confirm(`Cancel ${purchase.purchaseNumber}?`) && act('cancel', () => sellerApi.cancelPurchase(purchase.id))}
                className="inline-flex items-center gap-2 rounded-md border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                <XCircle size={16} /> Cancel order
              </button>
            )}
          </div>
          {purchase.status !== 'cancelled' && purchase.balanceDue > 0 && (
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
              <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder={`Amount (max ${purchase.balanceDue})`} className={inputClass} aria-label="Payment amount" />
              <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass} aria-label="Payment method">
                <option value="bank">Bank</option><option value="transfer">Transfer</option><option value="cash">Cash</option><option value="card">Card</option><option value="online">Online</option>
              </select>
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Reference" className={inputClass} aria-label="Payment reference" />
              <button type="button" disabled={Boolean(busy)} onClick={pay} className={secondaryButton}>{busy === 'pay' ? 'Saving…' : 'Record payment'}</button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function SellerPurchases() {
  const [tab, setTab] = useState('orders');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const { data, loading, error, reload } = useApiData(() => sellerApi.purchases({ status, page, limit: 10 }), JSON.stringify([status, page]));

  return (
    <div className="space-y-5">
      <Heading title="Buy Stock" description="Order stock from LUXORA-approved suppliers. When it arrives, confirm receipt and it is added to your listing for that product.">
        <div className="inline-flex rounded-lg border border-line bg-card p-1">
          {[['orders', 'My purchase orders'], ['catalog', 'Supplier catalog']].map(([value, label]) => (
            <button key={value} type="button" onClick={() => setTab(value)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${tab === value ? 'bg-ink text-white' : 'text-muted'}`}>{label}</button>
          ))}
        </div>
      </Heading>
      <Done>{notice}</Done>

      {tab === 'catalog' ? (
        <SupplyCatalog onOrdered={(result) => { setNotice(result.message); setTab('orders'); setPage(1); reload(); }} />
      ) : (
        <section className={panel}>
          <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-2">
            {['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((value) => (
              <button key={value} type="button" onClick={() => { setStatus(value); setPage(1); }} className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold ${status === value ? 'border-gold text-ink' : 'border-transparent text-muted'}`}>{statusLabel(value)}</button>
            ))}
          </div>
          {error ? <div className="p-4"><Problem message={error} retry={reload} /></div> : loading && !data ? <Spinner /> : !data.purchases.length ? (
            <Empty icon={ShoppingCart} title="No purchase orders" text="Order stock from the supplier catalog.">
              <button type="button" onClick={() => setTab('catalog')} className={primaryButton}>Browse supplier catalog</button>
            </Empty>
          ) : (
            <ul className="divide-y divide-line">
              {data.purchases.map((purchase) => (
                <PurchaseRow key={`${purchase.id}-${purchase.fulfillmentStatus}-${purchase.amountPaid}`} purchase={purchase} onChanged={(message) => { setNotice(message); reload(); }} />
              ))}
            </ul>
          )}
          {data && <Pages page={page} totalPages={data.pagination?.totalPages} onChange={setPage} />}
        </section>
      )}
    </div>
  );
}

/* ------------------------------ Store profile ------------------------------ */

const STORE_FIELDS = [
  ['name', 'Store name', 'Shown to customers on product pages', 80],
  ['description', 'About your store', '', 500],
  ['businessEmail', 'Business email', 'Shared with suppliers you buy from', 254],
  ['businessPhone', 'Business phone', 'Shared with suppliers you buy from', 30],
  ['address', 'Business / delivery address', 'Where suppliers deliver your stock', 200],
  ['city', 'City', '', 80],
  ['country', 'Country', '', 80],
  ['taxId', 'Tax ID / NTN', 'Optional', 80],
];

export function SellerStoreProfile() {
  const { data, loading, error, reload } = useApiData(() => sellerApi.storeProfile(), 'store-profile');
  if (error) return <Problem message={error} retry={reload} />;
  if (loading || !data) return <Spinner />;
  return <StoreProfileForm initial={data.store || {}} />;
}

function StoreProfileForm({ initial }) {
  const [form, setForm] = useState(() => Object.fromEntries(STORE_FIELDS.map(([key]) => [key, initial[key] || ''])));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');

  const save = async (event) => {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      setErrors({ name: 'Please enter your store name (at least 2 characters).' });
      return;
    }
    setSaving(true);
    setErrors({});
    setSaveError('');
    setNotice('');
    try {
      const result = await sellerApi.saveStoreProfile(form);
      setNotice(result.message);
    } catch (err) {
      setErrors(err.fields || {});
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <Heading title="Store Profile" description="Your public store name and the business details LUXORA and your suppliers use." />
      <form onSubmit={save} className={`${panel} space-y-4 p-5`}>
        <div className="grid gap-4 md:grid-cols-2">
          {STORE_FIELDS.map(([key, label, hint, max]) => (
            <label key={key} className={`block text-sm font-semibold text-ink ${key === 'description' || key === 'address' ? 'md:col-span-2' : ''}`}>
              {label}
              {key === 'description' ? (
                <textarea value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} maxLength={max} rows={3} className={`${inputClass} mt-1`} />
              ) : (
                <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} maxLength={max} className={`${inputClass} mt-1`} type={key === 'businessEmail' ? 'email' : 'text'} />
              )}
              {hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>}
              {errors[key] && <span className="mt-1 block text-xs font-normal text-red-700">{errors[key]}</span>}
            </label>
          ))}
        </div>
        {saveError && <Problem message={saveError} />}
        <Done>{notice}</Done>
        <button type="submit" disabled={saving} className={primaryButton}><Save size={16} /> {saving ? 'Saving…' : 'Save store profile'}</button>
      </form>
    </div>
  );
}