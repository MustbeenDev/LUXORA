import { ArrowRight, Heart, LoaderCircle, MapPin, Package } from 'lucide-react';
import { Link } from 'react-router';
import { BRAND } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';
import { useMyOrders } from '../../hooks/useMyOrders';
import { useShop } from '../../hooks/useShop';
import { formatPrice } from '../../utils/format';
import { STATUS_BADGE_CLASSES, formatOrderDate, getOrderItemCount, getOrderStatus } from '../../utils/orders';

function StatCard({ to, icon: Icon, label, value }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-md border border-line bg-card p-5 hover:border-ink"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand text-ink">
        <Icon className="h-5 w-5" strokeWidth={1.7} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-[28px] leading-none text-ink">{value}</span>
        <span className="mt-1 block text-[12.5px] text-muted">{label}</span>
      </span>
      <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
    </Link>
  );
}

/** Route: /account */
export default function AccountDashboard() {
  const { user } = useAuth();
  const { wishlistCount } = useShop();
  const { orders: myOrders, loading, error } = useMyOrders();
  const recentOrders = myOrders.slice(0, 3);
  const defaultAddress = user.addresses.find((address) => address.isDefault);

  return (
    <div className="space-y-6">
      <title>{`My Account | ${BRAND.name}`}</title>

      <div>
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-gold">My account</p>
        <h1 className="mt-1 font-serif text-[32px] leading-tight text-ink sm:text-[38px]">
          Welcome back, {user.firstName}
        </h1>
        <p className="mt-1 text-[14px] text-muted">Here’s a quick look at your orders, addresses and saved items.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard to="/account/orders" icon={Package} label="Orders" value={loading || error ? '–' : myOrders.length} />
        <StatCard to="/account/wishlist" icon={Heart} label="Wishlist items" value={wishlistCount} />
        <StatCard to="/account/addresses" icon={MapPin} label="Saved addresses" value={user.addresses.length} />
      </div>

      <section className="rounded-md border border-line bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-serif text-[22px] text-ink">Recent orders</h2>
          {myOrders.length > 0 && (
            <Link to="/account/orders" className="text-[13px] font-medium text-ink hover:text-olive">
              View all
            </Link>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-8" role="status" aria-label="Loading your orders">
            <LoaderCircle className="h-5 w-5 animate-spin text-muted" />
          </div>
        ) : error ? (
          <p role="alert" className="rounded-md bg-page px-5 py-6 text-center text-[13.5px] text-ink">
            Your orders couldn’t be loaded. {error}
          </p>
        ) : recentOrders.length === 0 ? (
          <div className="rounded-md bg-page px-5 py-8 text-center">
            <p className="text-[14px] text-ink">You haven’t placed any orders yet.</p>
            <Link
              to="/shop"
              className="mt-4 inline-flex h-10 items-center rounded-md bg-ink px-5 text-[13px] font-semibold text-white hover:bg-olive"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {recentOrders.map((order) => {
              const status = getOrderStatus(order);
              return (
                <li key={order.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
                  <div className="min-w-[140px] flex-1">
                    <p className="text-[14px] font-semibold text-ink">#{order.id}</p>
                    <p className="text-[12px] text-muted">
                      {formatOrderDate(order.createdAt)} · {getOrderItemCount(order)} item
                      {getOrderItemCount(order) === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${STATUS_BADGE_CLASSES[status.tone]}`}>
                    {status.label}
                  </span>
                  <span className="w-24 text-right text-[14px] font-bold text-ink">{formatPrice(order.totals.total)}</span>
                  <Link to={`/order/${order.id}`} className="text-[13px] font-medium text-ink underline underline-offset-4 hover:text-olive">
                    View
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-md border border-line bg-card p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-serif text-[22px] text-ink">Default address</h2>
          <Link to="/account/addresses" className="text-[13px] font-medium text-ink hover:text-olive">
            {defaultAddress ? 'Manage' : 'Add address'}
          </Link>
        </div>
        {defaultAddress ? (
          <p className="text-[13.5px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">
              {defaultAddress.firstName} {defaultAddress.lastName}
            </span>
            <br />
            {defaultAddress.address}
            {defaultAddress.apartment && `, ${defaultAddress.apartment}`}, {defaultAddress.city},{' '}
            {defaultAddress.province}
            <br />
            {defaultAddress.phone}
          </p>
        ) : (
          <p className="text-[13.5px] text-muted">No address saved yet. Add one for faster checkout.</p>
        )}
      </section>
    </div>
  );
}