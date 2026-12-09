import { useMemo, useState } from 'react';
import { BadgePercent, CircleAlert, CircleCheck, Pencil, Plus, ShoppingBag, Tag, Ticket, Trash2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { AdminPageHeader, EmptyState, Panel, StatCard } from '../../componentscopy/admin/AdminUI';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import Switch from '../../componentscopy/admin/Switch';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { HOME_NEWSLETTER } from '../../data/homeContent';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import {
  COUPON_STATUS,
  formatDiscount,
  formatEndDate,
  getCouponStatus,
  getCouponUsage,
} from '../../utils/adminCoupons';
import { formatPrice } from '../../utils/format';

function StatusBadge({ coupon }) {
  const status = COUPON_STATUS[getCouponStatus(coupon)];
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${status.className}`}>
      {status.label}
    </span>
  );
}

function RowActions({ coupon, onDelete }) {
  const iconButton = 'inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink';
  return (
    <span className="inline-flex items-center gap-1">
      <Link to={`/admin/coupons/${coupon.code}/edit`} aria-label={`Edit ${coupon.code}`} className={iconButton}>
        <Pencil className="h-4 w-4" />
      </Link>
      <button type="button" onClick={() => onDelete(coupon)} aria-label={`Delete ${coupon.code}`} className={iconButton}>
        <Trash2 className="h-4 w-4" />
      </button>
    </span>
  );
}

/** Route: /admin/coupons */
export default function AdminCoupons() {
  const { coupons, orders, updateCoupon, deleteCoupon } = useShop();
  const location = useLocation();
  // { type: 'success' | 'error', text }
  const [notice, setNotice] = useState(() => (location.state?.flash ? { type: 'success', text: location.state.flash } : null));
  const [pending, setPending] = useState(null); // coupon waiting for "Delete?" confirmation
  const [busyCode, setBusyCode] = useState(null); // coupon being saved on the server

  const usage = useMemo(() => getCouponUsage(orders), [orders]);
  const totals = Object.values(usage).reduce(
    (sum, item) => ({ orders: sum.orders + item.orders, discount: sum.discount + item.discount }),
    { orders: 0, discount: 0 },
  );
  const activeCount = coupons.filter((coupon) => getCouponStatus(coupon) === 'active').length;

  /** Runs a server change for one coupon, then shows what happened (or why it failed). */
  const runForCoupon = async (code, action, successText, failText) => {
    setBusyCode(code);
    try {
      await action();
      setNotice({ type: 'success', text: successText });
    } catch (error) {
      setNotice({ type: 'error', text: `${failText} ${error.message}` });
    }
    setBusyCode(null);
  };

  const toggleActive = (coupon, active) =>
    runForCoupon(
      coupon.code,
      () => updateCoupon(coupon.code, { active }),
      `${coupon.code} is now ${active ? 'on — customers can use it' : 'off'}.`,
      `${coupon.code} couldn’t be changed.`,
    );

  const confirmDelete = () => {
    const { code } = pending;
    setPending(null);
    runForCoupon(code, () => deleteCoupon(code), `${code} was deleted.`, `${code} couldn’t be deleted.`);
  };

  const minOrder = (coupon) => (coupon.minSubtotal > 0 ? formatPrice(coupon.minSubtotal) : '—');
  const ends = (coupon) => (coupon.expiresAt ? formatEndDate(coupon.expiresAt) : 'No end date');
  const used = (coupon) => usage[coupon.code]?.orders ?? 0;

  return (
    <>
      <title>{`Coupons | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Coupons"
        description="Discount codes customers can use in the cart and at checkout."
        actions={
          <Link to="/admin/coupons/new" className={adminButton.primary}>
            <Plus className="h-4 w-4" />
            Add coupon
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

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Active coupons" icon={Ticket} value={activeCount} hint={`of ${coupons.length} in total`} />
        <StatCard label="Orders with a coupon" icon={ShoppingBag} value={totals.orders} hint="All time, cancelled orders not included" />
        <StatCard label="Discount given" icon={BadgePercent} value={formatPrice(totals.discount)} hint="All time" />
      </div>

      <Panel bodyClassName="">
        {coupons.length === 0 ? (
          <EmptyState icon={Tag} title="No coupons yet" text="Create a code to give customers a discount or free delivery.">
            <Link to="/admin/coupons/new" className={adminButton.primary}>
              <Plus className="h-4 w-4" />
              Add coupon
            </Link>
          </EmptyState>
        ) : (
          <>
            {/* Table — tablets and up */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-page/60 text-[12px] uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Code</th>
                    <th scope="col" className="px-3 py-3 font-medium">Discount</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Min. order</th>
                    <th scope="col" className="px-3 py-3 font-medium">Ends</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Used</th>
                    <th scope="col" className="px-3 py-3 font-medium">On</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {coupons.map((coupon) => (
                    <tr key={coupon.code} className="hover:bg-page/60">
                      <td className="max-w-[300px] px-5 py-3.5">
                        <span className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/admin/coupons/${coupon.code}/edit`}
                            className="font-mono text-[13.5px] font-semibold tracking-wide text-ink hover:text-olive"
                          >
                            {coupon.code}
                          </Link>
                          <StatusBadge coupon={coupon} />
                          {coupon.showInCart && (
                            <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-medium text-ink">Shown in cart</span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-muted">{coupon.description}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-medium text-ink">{formatDiscount(coupon)}</td>
                      <td className="px-3 py-3.5 text-right text-ink">{minOrder(coupon)}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-muted">{ends(coupon)}</td>
                      <td className="px-3 py-3.5 text-right text-ink">
                        {used(coupon)} order{used(coupon) === 1 ? '' : 's'}
                      </td>
                      <td className="px-3 py-3.5">
                        <Switch
                          checked={coupon.active !== false}
                          label={`${coupon.code} on`}
                          disabled={busyCode === coupon.code}
                          onChange={(value) => toggleActive(coupon, value)}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <RowActions coupon={coupon} onDelete={setPending} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cards — phones */}
            <ul className="divide-y divide-line md:hidden">
              {coupons.map((coupon) => (
                <li key={coupon.code} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <Link to={`/admin/coupons/${coupon.code}/edit`} className="font-mono text-[14px] font-semibold tracking-wide text-ink">
                          {coupon.code}
                        </Link>
                        <StatusBadge coupon={coupon} />
                      </span>
                      <p className="mt-0.5 text-[12.5px] text-muted">{coupon.description}</p>
                    </div>
                    <Switch
                      checked={coupon.active !== false}
                      label={`${coupon.code} on`}
                      disabled={busyCode === coupon.code}
                      onChange={(value) => toggleActive(coupon, value)}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <p className="text-[12.5px] text-muted">
                      <span className="font-medium text-ink">{formatDiscount(coupon)}</span> · {ends(coupon)} · Used {used(coupon)}×
                    </p>
                    <RowActions coupon={coupon} onDelete={setPending} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={Boolean(pending)}
        title={`Delete ${pending?.code}?`}
        confirmLabel="Delete coupon"
        onConfirm={confirmDelete}
        onClose={() => setPending(null)}
      >
        Customers won’t be able to use this code any more. Past orders keep their discount.
        {pending?.code === HOME_NEWSLETTER.couponCode &&
          ' This code is also given to newsletter subscribers on the Home page — change couponCode in src/data/homeContent.js too.'}
      </ConfirmDialog>
    </>
  );
}