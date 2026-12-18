
import {
  Check,
  MapPin,
  MessageCircleQuestionMark,
  Store,
  X,
} from 'lucide-react';
import { Link } from 'react-router';
import { formatPrice } from '../../utils/format';
import {
  PAYMENT_STATUS_LABELS,
  STATUS_BADGE_CLASSES,
  formatOrderDate,
  getOrderItemCount,
  getOrderStatus,
  getPaymentStatus,
  getTrackingSteps,
} from '../../utils/orders';
import ImageWithFallback from '../common/ImageWithFallback';

function Timeline({ steps = [] }) {
  return (
    <ol className="relative">
      {steps.map((step, index) => {
        const done = step.state === 'done';
        const current = step.state === 'current';
        const cancelled = step.state === 'cancelled';
        const last = index === steps.length - 1;

        const circleClasses = {
          done: 'bg-olive text-white',
          current: 'bg-gold text-white ring-4 ring-gold/20',
          cancelled: 'bg-ink text-white',
          upcoming: 'border border-line bg-card text-muted',
        };

        return (
          <li
            key={step.id}
            className="relative flex gap-4 pb-7 last:pb-0"
          >
            {!last && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-32px)] w-[2px] ${
                  done ? 'bg-olive' : 'bg-line'
                }`}
                aria-hidden="true"
              />
            )}

            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                circleClasses[step.state] || circleClasses.upcoming
              }`}
            >
              {done && (
                <Check className="h-4 w-4" strokeWidth={3} />
              )}

              {cancelled && (
                <X className="h-4 w-4" strokeWidth={3} />
              )}

              {!done && !cancelled && index + 1}
            </span>

            <div className="pt-1">
              <p
                className={`text-[14.5px] ${
                  done || current || cancelled
                    ? 'font-semibold text-ink'
                    : 'text-muted'
                }`}
              >
                {step.label}

                {current && (
                  <span className="ml-2 rounded-full bg-gold/15 px-2 py-0.5 align-middle text-[11px] font-medium text-ink">
                    Current
                  </span>
                )}
              </p>

              <p className="mt-0.5 text-[13px] text-muted">
                {step.detail}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Creates seller groups from marketplace suborders or legacy items. */
function getSellerGroups(order) {
  const sellerOrders = Array.isArray(order?.sellerOrders)
    ? order.sellerOrders
    : [];

  if (sellerOrders.length > 0) {
    return sellerOrders.map((sellerOrder, index) => ({
      id: String(
        sellerOrder.sellerId?._id ||
        sellerOrder.sellerId ||
        sellerOrder._id ||
        index
      ),
      name:
        sellerOrder.sellerName ||
        sellerOrder.seller?.storeName ||
        sellerOrder.seller?.name ||
        sellerOrder.seller?.companyName ||
        'Marketplace Seller',
      orderNumber: sellerOrder.sellerOrderNumber || '',
      status: sellerOrder.status || order.status || 'processing',
      paymentStatus:
        sellerOrder.paymentStatus || order.paymentStatus || 'unpaid',
      items: Array.isArray(sellerOrder.items)
        ? sellerOrder.items
        : [],
      totals: sellerOrder.totals || {},
      trackingOrder: sellerOrder,
    }));
  }

  const groups = new Map();

  (order?.items || []).forEach((item, index) => {
    const sellerId = String(
      item.sellerId?._id ||
      item.sellerId ||
      item.seller?.id ||
      'luxora'
    );

    if (!groups.has(sellerId)) {
      groups.set(sellerId, {
        id: sellerId,
        name:
          item.sellerName ||
          item.seller?.storeName ||
          item.seller?.name ||
          'LUXORA',
        orderNumber: '',
        status: order.status || 'processing',
        paymentStatus: order.paymentStatus || 'unpaid',
        items: [],
        totals: {},
        trackingOrder: null,
      });
    }

    groups.get(sellerId).items.push({
      ...item,
      _trackingKey: `${sellerId}-${item.id || index}-${index}`,
    });
  });

  return Array.from(groups.values());
}

function SellerShipmentCard({ seller }) {
  const status = seller.trackingOrder
    ? getOrderStatus(seller.trackingOrder)
    : getOrderStatus({ status: seller.status });

  const steps = seller.trackingOrder
    ? getTrackingSteps(seller.trackingOrder)
    : null;

  const paymentStatus = seller.trackingOrder
    ? getPaymentStatus(seller.trackingOrder)
    : seller.paymentStatus;

  const paymentLabel =
    PAYMENT_STATUS_LABELS[paymentStatus] || 'Pending';

  const itemCount = seller.items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  return (
    <section className="rounded-md border border-line bg-page/40 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gold/10 text-gold">
            <Store className="h-5 w-5" />
          </span>

          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-ink">
              {seller.name}
            </h3>

            {seller.orderNumber && (
              <p className="mt-1 text-[11.5px] text-muted">
                Seller order #{seller.orderNumber}
              </p>
            )}

            <p className="mt-1 text-[11.5px] text-muted">
              {itemCount} item{itemCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-[11px] font-medium ${
            STATUS_BADGE_CLASSES[status.tone] ||
            STATUS_BADGE_CLASSES.muted
          }`}
        >
          {status.label}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-[11.5px] text-muted">
          Seller payment status
        </span>

        <span className="text-[11.5px] font-semibold capitalize text-ink">
          {paymentLabel}
        </span>
      </div>

      {steps && (
        <div className="mt-5 border-t border-line pt-5">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.1em] text-gold">
            Shipment progress
          </p>

          <Timeline steps={steps} />
        </div>
      )}

      <ul className="mt-4 divide-y divide-line border-t border-line">
        {seller.items.map((item, index) => (
          <li
            key={
              item._trackingKey ||
              `${seller.id}-${item.id || item.catalogProductId || index}-${index}`
            }
            className="flex items-center gap-3 py-3"
          >
            <ImageWithFallback
              src={item.image}
              alt={item.name || 'Order product'}
              showLabel={false}
              className="h-12 w-14 shrink-0 rounded-md border border-line"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">
                {item.name || 'Product'}
              </p>

              <p className="text-[12px] text-muted">
                {item.finishLabel || item.finish
                  ? `${item.finishLabel || item.finish} · `
                  : ''}
                Qty {item.quantity || 0}
              </p>
            </div>

            <span className="shrink-0 text-[12.5px] font-semibold text-ink">
              {formatPrice(
                Number(item.price || 0) *
                Number(item.quantity || 0)
              )}
            </span>
          </li>
        ))}
      </ul>

      {seller.totals.total != null && (
        <div className="flex justify-between gap-3 border-t border-line pt-3 text-[12.5px]">
          <span className="text-muted">Seller order total</span>

          <span className="font-bold text-ink">
            {formatPrice(seller.totals.total)}
          </span>
        </div>
      )}
    </section>
  );
}

/** Tracking result: overall order, seller shipments and delivery details. */
export default function OrderTrackingCard({ order }) {
  const status = getOrderStatus(order);
  const steps = getTrackingSteps(order);
  const itemCount = getOrderItemCount(order);

  const address = order.shippingAddress || {};
  const delivery = order.delivery || {};
  const payment = order.payment || {};
  const totals = order.totals || {};

  const sellerGroups = getSellerGroups(order);

  return (
    <article
      aria-labelledby="tracking-title"
      className="scroll-mt-24 overflow-hidden rounded-lg border border-line bg-card"
    >
      <header className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line bg-page/60 px-5 py-4 sm:px-6">
        <div>
          <p className="text-[12px] text-muted">Order</p>

          <h2
            id="tracking-title"
            className="text-[16px] font-bold text-ink"
          >
            #{order.id}
          </h2>
        </div>

        <div>
          <p className="text-[12px] text-muted">Placed on</p>

          <p className="text-[14px] font-medium text-ink">
            {formatOrderDate(order.createdAt)}
          </p>
        </div>

        <div>
          <p className="text-[12px] text-muted">Estimated delivery</p>

          <p className="text-[14px] font-medium text-ink">
            {delivery.eta || 'To be confirmed'}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-[12px] font-medium sm:ml-auto ${
            STATUS_BADGE_CLASSES[status.tone] ||
            STATUS_BADGE_CLASSES.muted
          }`}
        >
          {status.label}
        </span>
      </header>

      <div className="p-5 sm:p-6">
        {/* Overall order timeline */}
        <div>
          <p className="mb-5 text-[11px] font-medium uppercase tracking-[0.1em] text-gold">
            Overall order progress
          </p>

          <Timeline steps={steps} />
        </div>

        {/* Seller shipments */}
        <div className="mt-8 border-t border-line pt-6">
          <div className="mb-4">
            <h3 className="font-serif text-[21px] text-ink">
              Seller shipments
            </h3>

            <p className="mt-1 text-[12.5px] text-muted">
              {sellerGroups.length > 1
                ? `Your ${itemCount} items are being handled by ${sellerGroups.length} sellers.`
                : 'Products included in your order.'}
            </p>
          </div>

          {sellerGroups.length > 0 ? (
            <div className="space-y-4">
              {sellerGroups.map((seller) => (
                <SellerShipmentCard
                  key={seller.id}
                  seller={seller}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-md border border-line p-4 text-[13px] text-muted">
              No shipment details are available yet.
            </p>
          )}
        </div>

        {/* Delivery and payment details */}
        <div className="mt-8 grid gap-5 border-t border-line pt-6 sm:grid-cols-2">
          <div className="flex gap-2.5 text-[13px]">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-gold"
              strokeWidth={1.8}
            />

            <p className="text-muted">
              <span className="font-semibold text-ink">
                {address.firstName} {address.lastName}
              </span>

              <br />

              {[address.city, address.country]
                .filter(Boolean)
                .join(', ') || 'Delivery address unavailable'}

              <br />

              {delivery.label || ''}
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line pt-4 text-[13.5px] sm:border-t-0 sm:pt-0">
            <span className="text-muted">
              {payment.label || 'Payment'} ·{' '}
              {PAYMENT_STATUS_LABELS[getPaymentStatus(order)] || 'Pending'}
            </span>

            <span className="text-[16px] font-bold text-ink">
              {formatPrice(totals.total || 0)}
            </span>
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap gap-3 border-t border-line px-5 py-4 sm:px-6">
        <Link
          to={`/order/${order.id}`}
          className="inline-flex h-11 items-center rounded-md bg-ink px-5 text-[13.5px] font-semibold text-white hover:bg-olive"
        >
          View order details
        </Link>

        <Link
          to={`/contact?topic=order&order=${order.id}`}
          className="inline-flex h-11 items-center gap-2 rounded-md border border-line px-5 text-[13.5px] font-medium text-ink hover:border-ink"
        >
          <MessageCircleQuestionMark className="h-4 w-4" />
          Need help with this order?
        </Link>
      </footer>
    </article>
  );
}
