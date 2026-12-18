
import { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  CircleX,
  Clock,
  CreditCard,
  LoaderCircle,
  Lock,
  MapPin,
  PackageSearch,
  Printer,
  RotateCcw,
  Smartphone,
  Truck,
  User,
  X,
} from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import CheckoutSteps from '../componentscopy/checkout/CheckoutSteps';
import Container from '../componentscopy/common/Container';
import ImageWithFallback from '../componentscopy/common/ImageWithFallback';
import { BRAND } from '../data/siteConfig';
import { ONLINE_METHODS } from '../data/testPayments';
import {
  fetchOrder,
  getOrderAccessKey,
} from '../services/orderService';
import {
  createStripeCheckout,
  verifyStripeCheckout,
} from '../services/paymentService';
import { formatPrice } from '../utils/format';
import {
  getOrderStatusId,
  getPaymentStatus,
  getTrackingSteps,
} from '../utils/orders';
import NotFound from './NotFound';
import ReturnRequestForm from '../componentscopy/common/ReturnRequestForm';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const awaitsOnlinePayment = (order) =>
  getOrderStatusId(order) === 'pending_payment' &&
  getPaymentStatus(order) === 'unpaid' &&
  ONLINE_METHODS.includes(order.payment?.id);

const Transaction = ({ id }) =>
  id ? (
    <>
      {' '}
      Transaction <strong>{id}</strong>.
    </>
  ) : null;

/**
 * Groups order items by seller.
 * Legacy orders without seller information remain in one LUXORA group.
 */
function groupItemsBySeller(items = []) {
  const groups = new Map();

  items.forEach((item) => {
    const sellerId = String(
      item.sellerId?._id ||
      item.sellerId ||
      item.seller?.id ||
      item.seller?.name ||
      'luxora'
    );

    if (!groups.has(sellerId)) {
      groups.set(sellerId, {
        id: sellerId,
        name:
          item.sellerName ||
          item.seller?.storeName ||
          item.seller?.name ||
          (sellerId === 'luxora' ? 'LUXORA' : 'Marketplace Seller'),
        items: [],
      });
    }

    const group = groups.get(sellerId);

    if (
      group.name === 'Marketplace Seller' &&
      item.sellerName
    ) {
      group.name = item.sellerName;
    }

    group.items.push(item);
  });

  return Array.from(groups.values());
}

/**
 * Prefer server-generated sellerOrders because they contain
 * individual seller shipment status and order information.
 */
function getSellerGroups(order) {
  const sellerOrders = Array.isArray(order.sellerOrders)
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
      orderNumber: sellerOrder.sellerOrderNumber,
      status: sellerOrder.status,
      paymentStatus: sellerOrder.paymentStatus,
      order: sellerOrder,
      items: Array.isArray(sellerOrder.items)
        ? sellerOrder.items
        : [],
    }));
  }

  return groupItemsBySeller(order.items).map((group) => ({
    ...group,
    orderNumber: null,
    status: null,
    paymentStatus: null,
    order: null,
  }));
}

function PaymentNotice({ order, paymentCancelled }) {
  const { payment = {}, totals = {} } = order;
  const paymentStatus = getPaymentStatus(order);

  if (getOrderStatusId(order) === 'cancelled') {
    let refund = '';

    if (paymentStatus === 'refunded') {
      refund = ' Your payment has been refunded.';
    } else if (paymentStatus === 'paid') {
      refund = ' Your payment will be refunded to your original payment method.';
    }

    return (
      <Notice icon={CircleX} title="Order cancelled" highlight>
        This order has been cancelled.{refund} Contact us if you have any questions.
      </Notice>
    );
  }

  if (awaitsOnlinePayment(order)) {
    return paymentCancelled ? (
      <Notice icon={Clock} title="Payment cancelled" highlight>
        No money was taken. Your order is saved — complete the payment whenever you’re ready.
      </Notice>
    ) : (
      <Notice icon={Clock} title="Waiting for payment" highlight>
        Pay <strong>{formatPrice(totals.total)}</strong> with your selected online payment method.
        If an earlier try didn’t go through, no money was taken.
      </Notice>
    );
  }

  if (paymentStatus === 'refunded') {
    return (
      <Notice icon={RotateCcw} title="Payment refunded">
        Your payment of <strong>{formatPrice(totals.total)}</strong> was refunded to your original payment method.
      </Notice>
    );
  }

  if (payment.id === 'card' && paymentStatus === 'paid') {
    return (
      <Notice icon={CreditCard} title="Payment received">
        Paid with {payment.cardBrand} ending in {payment.cardLast4}.
        <Transaction id={payment.transactionId} />
      </Notice>
    );
  }

  if (
    (payment.id === 'jazzcash' || payment.id === 'easypaisa') &&
    paymentStatus === 'paid'
  ) {
    return (
      <Notice icon={Smartphone} title="Payment received">
        Paid with {payment.label} ({payment.walletNumber}).
        <Transaction id={payment.transactionId} />
      </Notice>
    );
  }

  if (paymentStatus === 'paid') {
    return (
      <Notice icon={Banknote} title="Paid on delivery">
        Paid in cash when your order arrived.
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
        highlight
          ? 'border-gold/40 bg-gold/10'
          : 'border-olive/30 bg-olive/10'
      }`}
    >
      <Icon
        className={`mt-0.5 h-5 w-5 shrink-0 ${
          highlight ? 'text-gold' : 'text-olive'
        }`}
        strokeWidth={1.8}
      />
      <div className="text-[13px] leading-relaxed text-ink">
        <p className="font-semibold">{title}</p>
        <p className="text-muted [&_strong]:font-semibold [&_strong]:text-ink">
          {children}
        </p>
      </div>
    </div>
  );
}

const STEP_CIRCLE = {
  done: 'bg-olive text-white',
  current: 'bg-gold text-white ring-4 ring-gold/20',
  cancelled: 'bg-ink text-white',
  upcoming: 'border border-line bg-card text-muted',
};

/** Order progress — follows the status set in the admin panel. */
function StatusTimeline({ order }) {
  const steps = getTrackingSteps(order);

  return (
    <ol
      className={`grid gap-2 ${
        steps.length === 2 ? 'grid-cols-2' : 'grid-cols-5'
      }`}
    >
      {steps.map((step, index) => {
        const reached = step.state !== 'upcoming';

        return (
          <li
            key={step.id}
            className="relative flex flex-col items-center text-center"
          >
            {index > 0 && (
              <span
                className={`absolute right-1/2 top-[13px] h-[2px] w-full ${
                  reached ? 'bg-olive' : 'bg-line'
                }`}
                aria-hidden="true"
              />
            )}

            <span
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ${
                STEP_CIRCLE[step.state]
              }`}
            >
              {step.state === 'done' && (
                <Check className="h-4 w-4" strokeWidth={3} />
              )}
              {step.state === 'cancelled' && (
                <X className="h-4 w-4" strokeWidth={3} />
              )}
              {(step.state === 'current' || step.state === 'upcoming') &&
                index + 1}
            </span>

            <span
              className={`mt-2 text-[11px] leading-tight sm:text-[12px] ${
                reached
                  ? 'font-semibold text-ink'
                  : 'text-muted'
              }`}
            >
              {step.label}
            </span>

            {index === steps.length - 1 && (
              <span className="mt-0.5 hidden text-[11px] text-muted sm:block">
                {step.detail}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Opens Stripe's hosted Checkout page for this order. */
function CompletePayment({ order, linkKey, onStale }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pay = async () => {
    setBusy(true);
    setError('');

    try {
      const key = linkKey || getOrderAccessKey(order.id);
      const result = await createStripeCheckout(order.id, key);

      if (!result?.url) {
        throw new Error('Stripe Checkout URL was not returned.');
      }

      window.location.assign(result.url);
    } catch (problem) {
      setBusy(false);

      if (problem.status === 409) {
        onStale();
      } else {
        setError(problem.message || 'Unable to open Stripe Checkout.');
      }
    }
  };

  return (
    <div className="mt-6 flex w-full max-w-sm flex-col items-center">
      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-7 text-[14px] font-semibold text-white hover:bg-olive disabled:opacity-70"
      >
        {busy ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <Lock className="h-4 w-4" />
        )}
        {busy
          ? 'Opening Stripe Checkout…'
          : `Pay with Stripe · ${formatPrice(order.totals.total)}`}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-[13px] text-ink">
          {error}
        </p>
      )}

      <p className="mt-2 text-[12px] text-muted">
        Secure test payment powered by Stripe
      </p>
    </div>
  );
}

function InfoCard({ icon: Icon, title, children }) {
  return (
    <div className="rounded-md border border-line bg-card p-5">
      <p className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.1em] text-gold">
        <Icon className="h-4 w-4" strokeWidth={1.8} />
        {title}
      </p>
      <div className="mt-3 text-[13.5px] leading-relaxed text-ink">
        {children}
      </div>
    </div>
  );
}

/** One seller's section inside a combined marketplace order. */
function SellerOrderSection({ seller, index }) {
  return (
    <section
      className="rounded-md border border-line bg-card p-5 sm:p-6"
      aria-label={`Products from ${seller.name}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
            Seller {index + 1}
          </p>
          <h3 className="mt-1 font-serif text-[20px] text-ink">
            {seller.name}
          </h3>
          {seller.orderNumber && (
            <p className="mt-1 text-[12px] text-muted">
              Seller order #{seller.orderNumber}
            </p>
          )}
        </div>

        {seller.status && (
          <span className="rounded-full border border-olive/30 bg-olive/10 px-3 py-1 text-[11px] font-semibold capitalize text-olive">
            {String(seller.status).replaceAll('_', ' ')}
          </span>
        )}
      </div>

      {seller.order && (
        <div className="mt-5 rounded-md border border-line bg-page/50 px-3 py-5 sm:px-5">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            Shipment progress
          </p>
          <StatusTimeline order={seller.order} />
        </div>
      )}

      <ul className="mt-3 divide-y divide-line">
        {seller.items.map((item, itemIndex) => {
          const itemKey = [
            item.sellerListingId || item.listingId || seller.id,
            item.id || item.catalogProductId || itemIndex,
            item.finishLabel || item.finish || '',
            itemIndex,
          ].join('-');

          return (
            <li
              key={itemKey}
              className="flex items-center gap-4 py-4"
            >
              <ImageWithFallback
                src={item.image}
                alt={item.name}
                showLabel={false}
                className="h-16 w-[84px] shrink-0 rounded-md border border-line"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {item.name}
                </p>
                <p className="text-[12px] text-muted">
                  {item.finishLabel || item.finish
                    ? `Finish: ${item.finishLabel || item.finish} · `
                    : ''}
                  Qty {item.quantity} × {formatPrice(item.price)}
                </p>
              </div>

              <span className="shrink-0 text-[14px] font-bold text-ink">
                {formatPrice(
                  Number(item.price || 0) * Number(item.quantity || 0)
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {seller.order?.totals?.total != null && (
        <div className="flex justify-between gap-4 border-t border-line pt-4 text-[13px]">
          <span className="font-medium text-muted">
            Seller order total
          </span>
          <span className="font-bold text-ink">
            {formatPrice(seller.order.totals.total)}
          </span>
        </div>
      )}
    </section>
  );
}

/**
 * Route: /order/:orderId
 * Opens for the browser that placed the order, the account it was placed with,
 * admins, and anyone with the link from the order emails.
 */
export default function OrderConfirmation() {
  const { orderId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const linkKey = searchParams.get('key');
  const placedOrder =
    location.state?.order?.id === orderId
      ? location.state.order
      : null;

  const paymentCancelled =
    searchParams.get('payment') === 'cancelled';

  const [loaded, setLoaded] = useState(null);
  const [reloads, setReloads] = useState(0);
  const [showReturnForm, setShowReturnForm] = useState(false);

  useEffect(() => {
    let active = true;

    const loadOrder = async () => {
      if (searchParams.get('stripe') === 'success') {
        const sessionId = searchParams.get('session_id');

        if (sessionId) {
          await verifyStripeCheckout(
            orderId,
            linkKey,
            sessionId
          ).catch(() => null);
        }
      }

      if (!active) return;

      try {
        const order = await fetchOrder(orderId, linkKey);

        if (active) {
          setLoaded({
            id: orderId,
            order,
            error: '',
          });
        }
      } catch (error) {
        if (active) {
          setLoaded({
            id: orderId,
            order: null,
            error:
              error.status === 404
                ? 'not-found'
                : error.message,
          });
        }
      }
    };

    loadOrder();

    return () => {
      active = false;
    };
  }, [orderId, linkKey, reloads]);

  const result =
    loaded?.id === orderId ? loaded : null;

  const order = result?.order ?? placedOrder;

  const sellerGroups = useMemo(
    () => (order ? getSellerGroups(order) : []),
    [order]
  );

  if (!order) {
    if (!result) {
      return (
        <Container
          className="flex justify-center py-32"
          role="status"
          aria-label="Loading your order"
        >
          <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
        </Container>
      );
    }

    return result.error === 'not-found' ? (
      <NotFound
        title="Order not found"
        message="We couldn’t find this order here. Log in to the account you ordered with, or use Track Order with your order number and email."
      />
    ) : (
      <NotFound
        title="Your order couldn’t be loaded"
        message={`${result.error} Please refresh the page to try again.`}
      />
    );
  }

  const {
    shippingAddress: address = {},
    contact = {},
    delivery = {},
    payment = {},
    totals = {},
  } = order;

  const awaitingPayment = awaitsOnlinePayment(order);

  const placedOn = order.createdAt
    ? dateFormat.format(new Date(order.createdAt))
    : 'Recently';

  return (
    <Container className="pb-16 lg:pb-20">
      <title>
        {awaitingPayment
          ? `Complete payment for order ${order.id} | ${BRAND.name}`
          : `Order ${order.id} confirmed | ${BRAND.name}`}
      </title>

      <CheckoutSteps current="confirmation" />

      <div className="mx-auto max-w-5xl">
        {/* Heading */}
        {awaitingPayment ? (
          <header className="flex flex-col items-center pt-2 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold/15">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold text-white">
                <Clock className="h-6 w-6" strokeWidth={2.4} />
              </span>
            </span>

            <p className="mt-5 text-[12px] font-medium uppercase tracking-[0.14em] text-gold">
              Payment not completed
            </p>

            <h1 className="mt-2 font-serif text-[34px] leading-tight text-ink sm:text-[42px]">
              Almost there, {address.firstName || 'there'}!
            </h1>

            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
              Your order{' '}
              <span className="font-semibold text-ink">
                #{order.id}
              </span>{' '}
              was saved on {placedOn}, but it isn’t paid yet.
              Complete the payment to confirm it — we’ll start preparing
              your items as soon as it goes through.
            </p>

            <CompletePayment
              order={order}
              linkKey={linkKey}
              onStale={() =>
                setReloads((count) => count + 1)
              }
            />
          </header>
        ) : (
          <header className="flex flex-col items-center pt-2 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-olive/15">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-olive text-white">
                <Check className="h-6 w-6" strokeWidth={3} />
              </span>
            </span>

            <p className="mt-5 text-[12px] font-medium uppercase tracking-[0.14em] text-gold">
              {getOrderStatusId(order) === 'cancelled'
                ? 'Order cancelled'
                : 'Order confirmed'}
            </p>

            <h1 className="mt-2 font-serif text-[34px] leading-tight text-ink sm:text-[42px]">
              Thank you, {address.firstName || 'for your order'}!
            </h1>

            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
              Your order{' '}
              <span className="font-semibold text-ink">
                #{order.id}
              </span>{' '}
              was placed on {placedOn}. Order updates will be sent to{' '}
              <span className="font-semibold text-ink">
                {contact.email}
              </span>.
            </p>
          </header>
        )}

        {/* Overall order progress */}
        <div className="mt-10 rounded-md border border-line bg-card px-4 py-6 sm:px-8">
          <p className="mb-5 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Overall order progress
          </p>
          <StatusTimeline order={order} />
        </div>

        <div className="mt-5">
          <PaymentNotice
            order={order}
            paymentCancelled={paymentCancelled}
          />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            {/* Seller-wise order details */}
            <section
              className="space-y-4"
              aria-label="Seller-wise order details"
            >
              <div>
                <h2 className="font-serif text-[22px] text-ink">
                  Order details
                </h2>
                <p className="mt-1 text-[12px] text-muted">
                  {sellerGroups.length > 1
                    ? `Your order contains products from ${sellerGroups.length} sellers. Each seller manages their own shipment.`
                    : 'Products included in your order.'}
                </p>
              </div>

              {sellerGroups.map((seller, index) => (
                <SellerOrderSection
                  key={seller.id}
                  seller={seller}
                  index={index}
                />
              ))}
            </section>

            {/* Customer information */}
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoCard icon={MapPin} title="Shipping address">
                <p className="font-semibold">
                  {address.firstName} {address.lastName}
                </p>
                <p className="text-muted">
                  {address.address}
                  {address.apartment && `, ${address.apartment}`}
                  <br />
                  {address.city}, {address.province}{' '}
                  {address.postalCode}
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
                <p className="text-muted">
                  Estimated arrival: {delivery.eta}
                </p>
                {order.notes && (
                  <p className="mt-1 text-muted">
                    Note: {order.notes}
                  </p>
                )}
              </InfoCard>

              <InfoCard icon={CreditCard} title="Payment">
                <p className="font-semibold">{payment.label}</p>
                <p className="text-muted">
                  {awaitingPayment && 'Not paid yet'}
                  {!awaitingPayment &&
                    payment.cardLast4 &&
                    `${payment.cardBrand} •••• ${payment.cardLast4}`}
                  {!awaitingPayment && payment.walletNumber}
                  {payment.id === 'cod' &&
                    'Pay when your order arrives'}
                </p>
                {payment.transactionId && (
                  <p className="break-all text-[12.5px] text-muted">
                    Transaction {payment.transactionId}
                  </p>
                )}
              </InfoCard>
            </div>
          </div>

          {/* Totals + actions */}
          <aside className="h-fit rounded-md border border-line bg-card p-5 sm:p-6 lg:sticky lg:top-[86px]">
            <h2 className="font-serif text-[22px] text-ink">
              Payment summary
            </h2>

            <dl className="mt-4 space-y-3 text-[13.5px]">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium text-ink">
                  {formatPrice(totals.subtotal)}
                </dd>
              </div>

              {totals.discount > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">
                    Discount ({totals.couponCode})
                  </dt>
                  <dd className="font-medium text-olive">
                    −{formatPrice(totals.discount)}
                  </dd>
                </div>
              )}

              <div className="flex justify-between gap-4">
                <dt className="text-muted">Shipping</dt>
                <dd
                  className={`font-medium ${
                    totals.shipping === 0
                      ? 'text-olive'
                      : 'text-ink'
                  }`}
                >
                  {totals.shipping === 0
                    ? 'Free'
                    : formatPrice(totals.shipping)}
                </dd>
              </div>

              <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
                <dt className="text-[15px] font-semibold text-ink">
                  Total
                </dt>
                <dd className="text-[24px] font-bold leading-none text-ink">
                  {formatPrice(totals.total)}
                </dd>
              </div>
            </dl>

            <Link
              to="/shop"
              className="mt-6 flex h-12 w-full items-center justify-center rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive"
            >
              Continue Shopping
            </Link>

            <Link
              to={`/track-order?order=${order.id}`}
              state={{ email: contact.email }}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-md border border-ink text-[13px] font-semibold text-ink hover:bg-ink hover:text-white"
            >
              <PackageSearch className="h-4 w-4" />
              Track this order
            </Link>

            {order.status === 'delivered' &&
              order.paymentStatus === 'paid' && (
                <button
                  type="button"
                  onClick={() =>
                    setShowReturnForm((current) => !current)
                  }
                  className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-md border border-olive text-[13px] font-semibold text-olive hover:bg-olive hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  {showReturnForm
                    ? 'Close Return Form'
                    : 'Request a Return'}
                </button>
              )}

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

        {showReturnForm && (
          <div className="mt-8">
            <ReturnRequestForm
              order={order}
              onClose={() => setShowReturnForm(false)}
              onSubmitted={() => setShowReturnForm(false)}
            />
          </div>
        )}
      </div>
    </Container>
  );
}
