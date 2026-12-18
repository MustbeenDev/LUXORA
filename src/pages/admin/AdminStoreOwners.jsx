import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Ban,
  CheckCircle2,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import { AdminPageHeader, EmptyState, Panel, StatCard } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import { adminStoreOwners, formatDay, formatMoney, statusLabel } from '../../services/marketplaceApi';
import { useApiData } from '../../hooks/useApiData';

const inputClass =
  'h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

const STATUS_BADGE = {
  active: 'bg-green-50 text-green-700',
  suspended: 'bg-red-50 text-red-700',
};

function PayoutForm({ owner, balance, onSaved }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('bank');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) return setError('Enter a payout amount greater than 0.');
    if (value > balance + 0.001) return setError(`The payout is more than the cleared balance (${formatMoney(balance)}).`);
    setSaving(true);
    setError('');
    try {
      const result = await adminStoreOwners.payout(owner.id, { amount: value, method, reference: reference.trim(), note: note.trim() });
      setAmount('');
      setReference('');
      setNote('');
      onSaved(result.accounting === 'recorded' ? result.message : `${result.message} (Accounting ${result.accounting})`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <label className="text-[12.5px] font-medium text-ink">
        Amount (USD)
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className={`${inputClass} mt-1`} placeholder={balance > 0 ? balance.toFixed(2) : '0.00'} />
      </label>
      <label className="text-[12.5px] font-medium text-ink">
        Method
        <select value={method} onChange={(e) => setMethod(e.target.value)} className={`${inputClass} mt-1`}>
          <option value="bank">Bank</option>
          <option value="transfer">Transfer</option>
          <option value="cash">Cash</option>
        </select>
      </label>
      <label className="text-[12.5px] font-medium text-ink">
        Reference
        <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} className={`${inputClass} mt-1`} placeholder="Bank transaction no." />
      </label>
      <label className="text-[12.5px] font-medium text-ink">
        Note
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={`${inputClass} mt-1`} placeholder="Optional" />
      </label>
      {error && <p className="text-[12.5px] text-red-700 sm:col-span-2">{error}</p>}
      <div className="sm:col-span-2">
        <button type="submit" disabled={saving || balance <= 0} className={adminButton.primary}>
          {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
          Record payout
        </button>
        {balance <= 0 && <span className="ml-3 text-[12px] text-muted">Nothing cleared to pay out yet.</span>}
      </div>
    </form>
  );
}

function OwnerDetail({ ownerId, onClose, onChanged }) {
  const { data, loading, error: loadError, reload: load } = useApiData(() => adminStoreOwners.get(ownerId), ownerId);
  const [actionError, setError] = useState('');
  const error = actionError || loadError;
  const [notice, setNotice] = useState('');
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reason, setReason] = useState('');

  const setStatus = async (status) => {
    setError('');
    try {
      const result = await adminStoreOwners.setStatus(ownerId, status, reason.trim());
      setNotice(result.message);
      setSuspendOpen(false);
      setReason('');
      load();
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading && !data) {
    return (
      <Panel className="p-8">
        <div className="flex items-center gap-2 text-sm text-muted">
          <LoaderCircle className="h-5 w-5 animate-spin" /> Loading store…
        </div>
      </Panel>
    );
  }

  if (!data) return <Panel className="p-5 text-sm text-red-700">{error || 'Store not found.'}</Panel>;

  const { storeOwner: owner, earnings } = data;

  return (
    <div className="space-y-4">
      <Panel
        title={owner.storeName}
        description={`${owner.firstName} ${owner.lastName} · ${owner.email}`}
        action={
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        }
      >
        {notice && <div className="mb-3 rounded-md border border-green-200 bg-green-50 p-2.5 text-[13px] text-green-800">{notice}</div>}
        {error && <div className="mb-3 rounded-md border border-red-200 bg-red-50 p-2.5 text-[13px] text-red-700">{error}</div>}
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex rounded-full px-2.5 py-1 text-[11.5px] font-medium capitalize ${STATUS_BADGE[owner.accountStatus]}`}>
            {owner.accountStatus}
          </span>
          {owner.suspendedReason && <span className="text-[12.5px] text-red-700">Reason: {owner.suspendedReason}</span>}
          <span className="text-[12.5px] text-muted">Joined {formatDay(owner.createdAt)}</span>
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
          <div><dt className="text-muted">Business email</dt><dd className="text-ink">{owner.store?.businessEmail || '—'}</dd></div>
          <div><dt className="text-muted">Business phone</dt><dd className="text-ink">{owner.store?.businessPhone || owner.phone || '—'}</dd></div>
          <div><dt className="text-muted">Location</dt><dd className="text-ink">{[owner.store?.city, owner.store?.country].filter(Boolean).join(', ') || '—'}</dd></div>
          <div><dt className="text-muted">Tax ID</dt><dd className="text-ink">{owner.store?.taxId || '—'}</dd></div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={`/admin/orders?seller=${owner.id}`} className={adminButton.secondary}>
            <ShoppingBag className="h-4 w-4" /> View orders
          </Link>
          {owner.accountStatus === 'suspended' ? (
            <button type="button" onClick={() => setStatus('active')} className={adminButton.primary}>
              <CheckCircle2 className="h-4 w-4" /> Re-activate store
            </button>
          ) : (
            <button type="button" onClick={() => setSuspendOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-md border border-red-200 px-4 text-[13px] font-semibold text-red-700 hover:bg-red-50">
              <Ban className="h-4 w-4" /> Suspend store
            </button>
          )}
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Gross sales" value={formatMoney(earnings.grossSales)} hint={`${earnings.clearedOrders + earnings.pendingOrders} active orders`} />
        <StatCard label="Commission" value={formatMoney(earnings.commission)} hint="Platform share" />
        <StatCard label="Cleared earnings" value={formatMoney(earnings.clearedEarnings)} hint={`${formatMoney(earnings.pendingEarnings)} pending`} />
        <StatCard label="Balance to pay" value={formatMoney(earnings.balance)} hint={`${formatMoney(earnings.paidOut)} paid out`} />
      </div>

      <Panel title="Record a payout" description="Only cleared earnings (delivered and paid orders) can be paid out. Payouts are posted to 2200 Seller Payables.">
        <PayoutForm owner={owner} balance={earnings.balance} onSaved={(message) => { setNotice(message); load(); onChanged(); }} />
      </Panel>

      <Panel title="Payout history" bodyClassName="">
        {!data.payouts.length ? (
          <p className="p-5 text-[13px] text-muted">No payouts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-page/60 text-[11.5px] uppercase tracking-[0.06em] text-muted">
                <tr><th className="px-5 py-2.5">Payout</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Method</th><th className="px-5 py-2.5 text-right">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td className="px-5 py-2.5 font-medium text-ink">{payout.payoutNumber}<span className="block text-[11.5px] font-normal text-muted">{payout.reference}</span></td>
                    <td className="px-3 py-2.5">{formatDay(payout.paidAt)}</td>
                    <td className="px-3 py-2.5 capitalize">{payout.method}</td>
                    <td className="px-5 py-2.5 text-right font-semibold">{formatMoney(payout.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Recent orders" bodyClassName="">
        {!data.orders.length ? (
          <p className="p-5 text-[13px] text-muted">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="bg-page/60 text-[11.5px] uppercase tracking-[0.06em] text-muted">
                <tr><th className="px-5 py-2.5">Order</th><th className="px-3 py-2.5">Seller status</th><th className="px-3 py-2.5">Payment</th><th className="px-3 py-2.5 text-right">Total</th><th className="px-5 py-2.5 text-right">Earnings</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.orders.map((order) => (
                  <tr key={order.orderNumber}>
                    <td className="px-5 py-2.5"><Link to={`/admin/orders/${order.orderNumber}`} className="font-semibold text-ink hover:text-olive">#{order.orderNumber}</Link><span className="block text-[11.5px] text-muted">{formatDay(order.createdAt)}</span></td>
                    <td className="px-3 py-2.5">{statusLabel(order.orderStatus === 'cancelled' ? 'cancelled' : order.sellerStatus)}</td>
                    <td className="px-3 py-2.5">{statusLabel(order.paymentStatus)}</td>
                    <td className="px-3 py-2.5 text-right">{formatMoney(order.total)}</td>
                    <td className="px-5 py-2.5 text-right font-semibold">{formatMoney(order.sellerEarnings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={`Listings (${data.listings.length})`} bodyClassName="">
        {!data.listings.length ? (
          <p className="p-5 text-[13px] text-muted">No listings yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.listings.map((listing) => (
              <li key={listing.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{listing.product?.name || 'Product removed'}</span>
                  <span className="text-[11.5px] text-muted">Stock {listing.stockQuantity} · {statusLabel(listing.status)}</span>
                </span>
                <span className="font-semibold">{formatMoney(listing.price)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ConfirmDialog open={suspendOpen} title={`Suspend ${owner.storeName}?`} confirmLabel="Suspend store" onConfirm={() => reason.trim() && setStatus('suspended')} onClose={() => setSuspendOpen(false)}>
        <p>The owner won’t be able to sign in and their listings disappear from the shop. Existing orders are kept.</p>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={300} placeholder="Reason (required)" className="mt-3 w-full rounded-md border border-line p-3 text-[13.5px] text-ink focus:border-gold focus:outline-none" />
      </ConfirmDialog>
    </div>
  );
}

/** Route: /admin/store-owners */
export default function AdminStoreOwners() {
  const [owners, setOwners] = useState([]);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminStoreOwners.list({ status, search: search.trim() });
      setOwners(data.storeOwners || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const totals = owners.reduce(
    (sum, owner) => ({
      sales: sum.sales + owner.grossSales,
      balance: sum.balance + Math.max(0, owner.balance),
      active: sum.active + (owner.accountStatus === 'active' ? 1 : 0),
    }),
    { sales: 0, balance: 0, active: 0 },
  );

  return (
    <>
      <title>Store Owners | LUXORA Admin</title>
      <AdminPageHeader
        title="Store Owners"
        description="Independent sellers on LUXORA: their sales, earnings, payouts and account status."
        actions={
          <button type="button" onClick={load} disabled={loading} className={adminButton.secondary}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Store Owners" value={owners.length} hint={`${totals.active} active`} icon={Store} />
        <StatCard label="Marketplace sales" value={formatMoney(totals.sales)} hint="Excludes cancelled & refunded" icon={ShoppingBag} />
        <StatCard label="Owed to stores" value={formatMoney(totals.balance)} hint="Cleared, not yet paid out" icon={Wallet} />
        <StatCard label="Suspended" value={owners.length - totals.active} hint="Hidden from the shop" icon={Ban} />
      </div>

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className={`grid gap-5 ${selected ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]' : ''}`}>
        <Panel bodyClassName="" className="self-start">
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search store, owner or email…" className={`${inputClass} pl-9`} aria-label="Search store owners" />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputClass} sm:w-40`} aria-label="Filter by status">
              <option value="all">All stores</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          {loading && !owners.length ? (
            <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted"><LoaderCircle className="h-5 w-5 animate-spin" /> Loading…</div>
          ) : !owners.length ? (
            <EmptyState icon={Store} title="No Store Owners yet" text="Sellers who register through the Seller Portal appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {owners.map((owner) => (
                <li key={owner.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(owner.id)}
                    className={`flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-page/60 ${selected === owner.id ? 'bg-sand/60' : ''}`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand font-serif text-lg text-ink">
                      {owner.storeName.charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-semibold text-ink">{owner.storeName}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium capitalize ${STATUS_BADGE[owner.accountStatus]}`}>{owner.accountStatus}</span>
                      </span>
                      <span className="block truncate text-[12px] text-muted">{owner.email}</span>
                      <span className="block text-[12px] text-muted">
                        {owner.listings.active} active listings · {owner.orders} orders · {formatMoney(owner.grossSales)} sales
                      </span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="block text-[11.5px] text-muted">Balance</span>
                      <span className={`block font-semibold ${owner.balance < 0 ? 'text-red-700' : 'text-ink'}`}>{formatMoney(owner.balance)}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {selected && <OwnerDetail key={selected} ownerId={selected} onClose={() => setSelected(null)} onChanged={load} />}
      </div>
    </>
  );
}
