import { CircleAlert, LoaderCircle, Package } from 'lucide-react';
import { Link } from 'react-router';
import ImageWithFallback from '../../componentscopy/common/ImageWithFallback';
import { BRAND } from '../../data/siteConfig';
import { useMyOrders } from '../../hooks/useMyOrders';
import { formatPrice } from '../../utils/format';
import { STATUS_BADGE_CLASSES, formatOrderDate, getOrderItemCount, getOrderStatus } from '../../utils/orders';

/** Route: /account/orders — orders placed while logged in to this account (loaded from the server). */
export default function AccountOrders() {
  const { orders: myOrders, loading, error } = useMyOrders();

  return (
    <section>
      <title>{`My Orders | ${BRAND.name}`}</title>
      <h1 className="mb-5 font-serif text-[30px] leading-none text-ink sm:text-[34px]">My Orders</h1>

      {loading ? (
        <div className="flex justify-center py-16" role="status" aria-label="Loading your orders">
          <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
        </div>
      ) : error ? (
        <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
          <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          Your orders couldn’t be loaded. {error}
        </p>
      ) : myOrders.length === 0 ? (
        <div className="flex flex-col items-center rounded-md border border-dashed border-line bg-card/60 px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
            <Package className="h-7 w-7 text-ink" strokeWidth={1.5} />
          </span>
          <h2 className="mt-5 font-serif text-[26px] text-ink">No orders yet</h2>
          <p className="mt-2 max-w-sm text-[14px] text-muted">
            Orders you place while logged in to this account will appear here.
          </p>
          <Link
            to="/shop"
            className="mt-7 inline-flex h-11 items-center rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {myOrders.map((order) => {
            const status = getOrderStatus(order);
            const itemCount = getOrderItemCount(order);
            return (
              <li key={order.id} className="overflow-hidden rounded-md border border-line bg-card">
                <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line bg-page/60 px-5 py-3 text-[12.5px]">
                  <div>
                    <p className="text-muted">Order</p>
                    <p className="font-semibold text-ink">#{order.id}</p>
                  </div>
                  <div>
                    <p className="text-muted">Placed on</p>
                    <p className="font-medium text-ink">{formatOrderDate(order.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Total</p>
                    <p className="font-semibold text-ink">{formatPrice(order.totals.total)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Payment</p>
                    <p className="font-medium text-ink">{order.payment.label}</p>
                  </div>
                  <span className={`ml-auto rounded-full px-2.5 py-1 text-[11.5px] font-medium ${STATUS_BADGE_CLASSES[status.tone]}`}>
                    {status.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="flex -space-x-3">
                    {order.items.slice(0, 4).map((item) => (
                      <ImageWithFallback
                        key={`${item.id}-${item.finishLabel}`}
                        src={item.image}
                        alt={item.name}
                        showLabel={false}
                        className="h-14 w-14 rounded-md border-2 border-card"
                      />
                    ))}
                  </div>
                  <p className="min-w-0 flex-1 text-[13px] text-muted">
                    <span className="font-medium text-ink">{order.items[0].name}</span>
                    {order.items.length > 1 && ` + ${order.items.length - 1} more`} · {itemCount} item
                    {itemCount === 1 ? '' : 's'}
                    <br />
                    {order.delivery.label} · Est. {order.delivery.eta}
                  </p>
                  <Link
                    to={`/order/${order.id}`}
                    className="inline-flex h-10 items-center rounded-md border border-ink px-4 text-[13px] font-semibold text-ink hover:bg-ink hover:text-white"
                  >
                    View details
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}