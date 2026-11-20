import { Banknote, Check, CreditCard, MapPin, Printer, Smartphone, Truck, User } from 'lucide-react';
import { Link, useParams } from 'react-router';
import CheckoutSteps from '../componentscopy/checkout/CheckoutSteps';
import Container from '../componentscopy/common/Container';
import ImageWithFallback from '../componentscopy/common/ImageWithFallback';
import { BRAND } from '../data/siteConfig';
import { useShop } from '../hooks/useShop';
import { formatPrice } from '../utils/format';
import NotFound from './NotFound';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function PaymentNotice({ order }) {
  const { payment, totals } = order;

  if (payment.id === 'card') {
    return (
      <Notice icon={CreditCard} title="Payment received">
        Paid with {payment.cardBrand} ending in {payment.cardLast4}.
      </Notice>
    );
  }
  if (payment.id === 'jazzcash' || payment.id === 'easypaisa') {
    return (
      <Notice icon={Smartphone} title="Payment pending" highlight>
        Approve the {payment.label} request sent to <strong>{payment.walletNumber}</strong> to confirm your
        order.
      </Notice>
    );
  }
  return (
    <Notice icon={Banknote} title="Cash on Delivery" highlight>
      Please keep <strong>{formatPrice(totals.total)}</strong> ready — pay when your order arrives.
    </Notice>
  );
}

function Notice({ icon: Icon, title, children, highlight = false }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-md border px-4 py-3.5 ${
        highlight ? 'border-gold/40 bg-gold/10' : 'border-olive/30 bg-olive/10'
      }`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${highlight ? 'text-gold' : 'text-olive'}`} strokeWidth={1.8} />
      <div className="text-[13px] leading-relaxed text-ink">
        <p className="font-semibold">{title}</p>
        <p className="text-muted [&_strong]:font-semibold [&_strong]:text-ink">{children}</p>
      </div>
    </div>
  );
}

function StatusTimeline({ eta }) {
  const steps = [
    { label: 'Order placed', done: true },
    { label: 'Processing', done: false },
    { label: 'Shipped', done: false },
    { label: 'Delivered', done: false, note: eta },
  ];

  return (
    <ol className="grid grid-cols-4 gap-2">
      {steps.map((step, index) => (
        <li key={step.label} className="relative flex flex-col items-center text-center">
          {index > 0 && (
            <span
              className={`absolute right-1/2 top-[13px] h-[2px] w-full ${step.done ? 'bg-olive' : 'bg-line'}`}
              aria-hidden="true"
            />
          )}
          <span
            className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ${
              step.done ? 'bg-olive text-white' : 'border border-line bg-card text-muted'
            }`}
          >
            {step.done ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
          </span>
          <span className={`mt-2 text-[12px] ${step.done ? 'font-semibold text-ink' : 'text-muted'}`}>
            {step.label}
          </span>
          {step.note && <span className="mt-0.5 hidden text-[11px] text-muted sm:block">Est. {step.note}</span>}
        </li>
      ))}
    </ol>
  );
}

function InfoCard({ icon: Icon, title, children }) {
  return (
    <div className="rounded-md border border-line bg-card p-5">
      <p className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.1em] text-gold">
        <Icon className="h-4 w-4" strokeWidth={1.8} />
        {title}
      </p>
      <div className="mt-3 text-[13.5px] leading-relaxed text-ink">{children}</div>
    </div>
  );
}

/** Route: /order/:orderId */
export default function OrderConfirmation() {
  const { orderId } = useParams();
  const { getOrder } = useShop();
  const order = getOrder(orderId);

  if (!order) {
    return (
      <NotFound
        title="Order not found"
        message="We couldn’t find this order. It may have been placed in a different browser or on another device."
      />
    );
  }

  const { shippingAddress: address, contact, delivery, payment, items, totals } = order;

  return (
    <Container className="pb-16 lg:pb-20">
      <title>{`Order ${order.id} confirmed | ${BRAND.name}`}</title>
      <CheckoutSteps current="confirmation" />

      <div className="mx-auto max-w-5xl">
        {/* Heading */}
        <header className="flex flex-col items-center pt-2 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-olive/15">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-olive text-white">
              <Check className="h-6 w-6" strokeWidth={3} />
            </span>
          </span>
          <p className="mt-5 text-[12px] font-medium uppercase tracking-[0.14em] text-gold">Order confirmed</p>
          <h1 className="mt-2 font-serif text-[34px] leading-tight text-ink sm:text-[42px]">
            Thank you, {address.firstName}!
          </h1>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
            Your order <span className="font-semibold text-ink">#{order.id}</span> was placed on{' '}
            {dateFormat.format(new Date(order.createdAt))}. Order updates will be sent to{' '}
            <span className="font-semibold text-ink">{contact.email}</span>.
          </p>
        </header>

        <div className="mt-10 rounded-md border border-line bg-card px-4 py-6 sm:px-8">
          <StatusTimeline eta={delivery.eta} />
        </div>

        <div className="mt-5">
          <PaymentNotice order={order} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            {/* Items */}
            <section className="rounded-md border border-line bg-card p-5 sm:p-6" aria-label="Items in your order">
              <h2 className="font-serif text-[22px] text-ink">Order details</h2>
              <ul className="mt-4 divide-y divide-line">
                {items.map((item) => (
                  <li key={`${item.id}-${item.finishLabel}`} className="flex items-center gap-4 py-4">
                    <ImageWithFallback
                      src={item.image}
                      alt={item.name}
                      showLabel={false}
                      className="h-16 w-[84px] shrink-0 rounded-md border border-line"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-ink">{item.name}</p>
                      <p className="text-[12px] text-muted">
                        Finish: {item.finishLabel} · Qty {item.quantity} × {formatPrice(item.price)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[14px] font-bold text-ink">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <InfoCard icon={MapPin} title="Shipping address">
                <p className="font-semibold">
                  {address.firstName} {address.lastName}
                </p>
                <p className="text-muted">
                  {address.address}
                  {address.apartment && `, ${address.apartment}`}
                  <br />
                  {address.city}, {address.province} {address.postalCode}
                  <br />
                  {address.country}
                </p>
              </InfoCard>
              <InfoCard icon={User} title="Contact">
                <p>{contact.email}</p>
                <p className="text-muted">{contact.phone}</p>
              </InfoCard>
              <InfoCard icon={Truck} title="Delivery">
                <p className="font-semibold">{delivery.label}</p>
                <p className="text-muted">Estimated arrival: {delivery.eta}</p>
                {order.notes && <p className="mt-1 text-muted">Note: {order.notes}</p>}
              </InfoCard>
              <InfoCard icon={CreditCard} title="Payment">
                <p className="font-semibold">{payment.label}</p>
                <p className="text-muted">
                  {payment.cardLast4 && `${payment.cardBrand} •••• ${payment.cardLast4}`}
                  {payment.walletNumber}
                  {payment.id === 'cod' && 'Pay when your order arrives'}
                </p>
              </InfoCard>
            </div>
          </div>

          {/* Totals + actions */}
          <aside className="h-fit rounded-md border border-line bg-card p-5 sm:p-6 lg:sticky lg:top-[86px]">
            <h2 className="font-serif text-[22px] text-ink">Payment summary</h2>
            <dl className="mt-4 space-y-3 text-[13.5px]">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium text-ink">{formatPrice(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Discount ({totals.couponCode})</dt>
                  <dd className="font-medium text-olive">−{formatPrice(totals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Shipping</dt>
                <dd className={`font-medium ${totals.shipping === 0 ? 'text-olive' : 'text-ink'}`}>
                  {totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping)}
                </dd>
              </div>
              <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
                <dt className="text-[15px] font-semibold text-ink">Total</dt>
                <dd className="text-[24px] font-bold leading-none text-ink">{formatPrice(totals.total)}</dd>
              </div>
            </dl>

            <Link
              to="/"
              className="mt-6 flex h-12 w-full items-center justify-center rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive"
            >
              Continue Shopping
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-md border border-line bg-card text-[13px] font-medium text-ink hover:border-ink"
            >
              <Printer className="h-4 w-4" />
              Print receipt
            </button>
          </aside>
        </div>
      </div>
    </Container>
  );
}