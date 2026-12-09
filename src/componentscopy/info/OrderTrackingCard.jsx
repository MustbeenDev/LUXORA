import { Check, MapPin, MessageCircleQuestionMark, X } from 'lucide-react';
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

function Timeline({ steps }) {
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
          <li key={step.id} className="relative flex gap-4 pb-7 last:pb-0">
            {!last && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-32px)] w-[2px] ${done ? 'bg-olive' : 'bg-line'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${circleClasses[step.state]}`}
            >
              {done && <Check className="h-4 w-4" strokeWidth={3} />}
              {cancelled && <X className="h-4 w-4" strokeWidth={3} />}
              {!done && !cancelled && index + 1}
            </span>
            <div className="pt-1">
              <p className={`text-[14.5px] ${done || current || cancelled ? 'font-semibold text-ink' : 'text-muted'}`}>
                {step.label}
                {current && (
                  <span className="ml-2 rounded-full bg-gold/15 px-2 py-0.5 align-middle text-[11px] font-medium text-ink">
                    Current
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-[13px] text-muted">{step.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Tracking result: status timeline, items and delivery details. */
export default function OrderTrackingCard({ order }) {
  const status = getOrderStatus(order);
  const steps = getTrackingSteps(order);
  const itemCount = getOrderItemCount(order);
  const { shippingAddress: address } = order;

  return (
    <article
      id="tracking-result"
      aria-labelledby="tracking-title"
      className="scroll-mt-24 overflow-hidden rounded-lg border border-line bg-card"
    >
      <header className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line bg-page/60 px-5 py-4 sm:px-6">
        <div>
          <p className="text-[12px] text-muted">Order</p>
          <h2 id="tracking-title" className="text-[16px] font-bold text-ink">
            #{order.id}
          </h2>
        </div>
        <div>
          <p className="text-[12px] text-muted">Placed on</p>
          <p className="text-[14px] font-medium text-ink">{formatOrderDate(order.createdAt)}</p>
        </div>
        <div>
          <p className="text-[12px] text-muted">Estimated delivery</p>
          <p className="text-[14px] font-medium text-ink">{order.delivery.eta}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-[12px] font-medium sm:ml-auto ${STATUS_BADGE_CLASSES[status.tone]}`}>
          {status.label}
        </span>
      </header>

      <div className="grid gap-8 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <Timeline steps={steps} />

        <div className="space-y-5 md:border-l md:border-line md:pl-8">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-gold">
              {itemCount} item{itemCount === 1 ? '' : 's'}
            </p>
            <ul className="mt-3 space-y-3">
              {order.items.map((item) => (
                <li key={`${item.id}-${item.finishLabel}`} className="flex items-center gap-3">
                  <ImageWithFallback
                    src={item.image}
                    alt={item.name}
                    showLabel={false}
                    className="h-12 w-14 shrink-0 rounded-md border border-line"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{item.name}</p>
                    <p className="text-[12px] text-muted">
                      {item.finishLabel} · Qty {item.quantity}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex gap-2.5 text-[13px]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" strokeWidth={1.8} />
            <p className="text-muted">
              <span className="font-semibold text-ink">
                {address.firstName} {address.lastName}
              </span>
              <br />
              {address.city}, {address.country}
              <br />
              {order.delivery.label}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-line pt-4 text-[13.5px]">
            <span className="text-muted">
              {order.payment.label} · {PAYMENT_STATUS_LABELS[getPaymentStatus(order)]}
            </span>
            <span className="text-[16px] font-bold text-ink">{formatPrice(order.totals.total)}</span>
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