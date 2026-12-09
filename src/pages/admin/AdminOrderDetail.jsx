import { useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CircleAlert,
  CircleCheck,
  CreditCard,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Printer,
  SearchX,
  Smartphone,
  Truck,
} from 'lucide-react';
import { Link, useParams } from 'react-router';
import { AdminPageHeader, EmptyState, OrderStatusBadge, Panel, PaymentBadge } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import PaymentAttempts from '../../componentscopy/admin/PaymentAttempts';
import ImageWithFallback from '../../componentscopy/common/ImageWithFallback';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { getCustomerPath } from '../../utils/adminCustomers';
import { formatPrice } from '../../utils/format';
import {
  ORDER_STATUSES,
  formatOrderDateTime,
  getCustomerName,
  getOrderStatusId,
  getOrdersForEmail,
  getPaymentStatus,
} from '../../utils/orders';

const PAYMENT_ICONS = { card: CreditCard, jazzcash: Smartphone, easypaisa: Smartphone, cod: Banknote };
const statusLabel = (id) => ORDER_STATUSES.find((status) => status.id === id)?.label ?? id;

// The customer can be emailed when the order moves to one of these (the server sends the email).
const EMAILED_STATUSES = ['shipped', 'out_for_delivery', 'delivered', 'cancelled'];
const EMAIL_NOTES = {
  sent: 'The customer has been emailed.',
  'not-set-up': 'No email was sent — emails aren’t set up yet (see Admin → Settings).',
};

/** Change status + optional note. The server saves a history entry the customer's tracking page uses. */
function StatusForm({ order, onSave, message, saving }) {
  const current = getOrderStatusId(order);
  const [status, setStatus] = useState(current);
  const [note, setNote] = useState('');
  const [notify, setNotify] = useState(true);
  const paid = getPaymentStatus(order) === 'paid';
  const canEmail = status !== current && EMAILED_STATUSES.includes(status) && !order.demo;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!saving) onSave(status, note, canEmail && notify);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <label htmlFor="order-status" className="mb-1.5 block text-[12.5px] font-medium text-ink">
          Order status
        </label>
        <select
          id="order-status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
        >
          {ORDER_STATUSES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
              {item.id === current ? ' (current)' : ''}
            </option>
          ))}
        </select>
      </div>

      {status === 'cancelled' && current !== 'cancelled' && (
        <p className="rounded-md bg-gold/10 px-3 py-2.5 text-[12.5px] leading-relaxed text-ink">
          The customer will see this order as cancelled.
          {paid && ' The payment has been received — remember to refund it.'}
        </p>
      )}

      <div>
        <label htmlFor="order-note" className="mb-1.5 block text-[12.5px] font-medium text-ink">
          Note <span className="font-normal text-muted">(optional, for your team)</span>
        </label>
        <textarea
          id="order-note"
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="e.g. Sent with TCS, tracking 123456"
          className="w-full resize-y rounded-md border border-line bg-card px-3 py-2 text-[13.5px] text-ink placeholder:text-muted/70 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
        />
      </div>

      {canEmail && (
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-ink">
          <input
            id="order-notify"
            type="checkbox"
            checked={notify}
            onChange={(event) => setNotify(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent-olive)]"
          />
          <span>
            Email the customer about this change
            <span className="block text-[12px] text-muted">The note above is never included.</span>
          </span>
        </label>
      )}

      <button type="submit" disabled={status === current || saving} className={`${adminButton.primary} w-full`}>
        {saving ? 'Saving…' : 'Update status'}
      </button>
      <p
        role={message?.error ? 'alert' : 'status'}
        className={`flex min-h-5 items-center gap-1.5 text-[12.5px] ${message?.error ? 'text-ink' : 'text-olive'}`}
      >
        {message && (message.error ? <CircleAlert className="h-4 w-4 shrink-0 text-gold" /> : <CircleCheck className="h-4 w-4 shrink-0" />)}
        {message?.text}
      </p>
    </form>
  );
}

/** Route: /admin/orders/:orderId */
export default function AdminOrderDetail() {
  const { orderId } = useParams();
  const { orders, getOrder, updateOrder } = useShop();
  // { orderId, text, error } so the message never shows on a different order.
  const [statusMessage, setStatusMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const order = getOrder(orderId);

  /** Saves a change on the server, then shows `successText` and whether the customer was emailed (or why it failed). */
  const save = async (changes, successText = '') => {
    setSaving(true);
    try {
      const { email } = await updateOrder(order.id, changes);
      const text = [successText, EMAIL_NOTES[email]].filter(Boolean).join(' ');
      setStatusMessage(text ? { orderId: order.id, text } : null);
    } catch (error) {
      setStatusMessage({ orderId: order.id, text: `Not saved: ${error.message}`, error: true });
    }
    setSaving(false);
  };

  if (!order) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Order not found" text={`There is no order with the number ${orderId}.`}>
          <Link to="/admin/orders" className={adminButton.secondary}>
            Back to orders
          </Link>
        </EmptyState>
      </Panel>
    );
  }

  const { shippingAddress: address, contact, delivery, payment, items, totals } = order;
  const statusId = getOrderStatusId(order);
  const paymentStatus = getPaymentStatus(order);
  const customerOrders = getOrdersForEmail(orders, contact.email).length;
  const PaymentIcon = PAYMENT_ICONS[payment.id] ?? CreditCard;
  const history = [...(order.history ?? [])].reverse();

  return (
    <>
      <title>{`Order ${order.id} | ${BRAND.name} Admin`}</title>

      <AdminPageHeader
        title={`Order #${order.id}`}
        description={`Placed ${formatOrderDateTime(order.createdAt)}`}
        actions={
          <>
            <a href={`/order/${order.id}`} target="_blank" rel="noreferrer" className={adminButton.secondary}>
              <ExternalLink className="h-4 w-4" />
              Customer’s view
            </a>
            <button type="button" onClick={() => window.print()} className={adminButton.secondary}>
              <Printer className="h-4 w-4" />
              Print
            </button>
          </>
        }
      >
        <Link to="/admin/orders" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink print:hidden">
          <ArrowLeft className="h-4 w-4" />
          All orders
        </Link>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <OrderStatusBadge order={order} />
          <PaymentBadge order={order} />
          {order.demo && <span className="rounded-full border border-dashed border-line px-2.5 py-0.5 text-[11.5px] text-muted">Sample order</span>}
        </div>
      </AdminPageHeader>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Panel title={`Items (${items.reduce((sum, item) => sum + item.quantity, 0)})`} bodyClassName="">
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li key={`${item.id}-${item.finishLabel}`} className="flex items-center gap-4 px-5 py-4">
                  <ImageWithFallback
                    src={item.image}
                    alt=""
                    showLabel={false}
                    className="h-14 w-[72px] shrink-0 rounded-md border border-line"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-ink">{item.name}</p>
                    <p className="text-[12.5px] text-muted">
                      {item.finishLabel} · {item.quantity} × {formatPrice(item.price)}
                    </p>
                  </div>
                  <span className="text-[14px] font-semibold text-ink">{formatPrice(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line px-5 py-4 text-[13.5px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="text-ink">{formatPrice(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Discount ({totals.couponCode})</dt>
                  <dd className="text-olive">−{formatPrice(totals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="text-ink">{totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-[15px]">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="font-bold text-ink">{formatPrice(totals.total)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Activity">
            <ol className="space-y-4">
              {history.map((entry) => (
                <li key={`${entry.status}-${entry.at}`} className="flex gap-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-olive" aria-hidden="true" />
                  <div>
                    <p className="text-[13.5px] font-medium text-ink">{statusLabel(entry.status)}</p>
                    <p className="text-[12px] text-muted">{formatOrderDateTime(entry.at)}</p>
                    {entry.note && <p className="mt-1 text-[13px] text-ink/80">“{entry.note}”</p>}
                  </div>
                </li>
              ))}
              <li className="flex gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-line" aria-hidden="true" />
                <div>
                  <p className="text-[13.5px] font-medium text-ink">Order placed</p>
                  <p className="text-[12px] text-muted">{formatOrderDateTime(order.createdAt)}</p>
                </div>
              </li>
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Update status" className="print:hidden">
            {/* `key` resets the form whenever the status changes (here or via "Mark as paid"). */}
            <StatusForm
              key={statusId}
              order={order}
              saving={saving}
              message={statusMessage?.orderId === order.id ? statusMessage : null}
              onSave={(status, note, notify) => save({ status, note, notify }, `Status updated to ${statusLabel(status)}.`)}
            />
          </Panel>

          <Panel title="Payment" action={<PaymentBadge order={order} />}>
            <p className="flex items-center gap-2.5 text-[13.5px] font-medium text-ink">
              <PaymentIcon className="h-4 w-4 text-gold" strokeWidth={1.8} />
              {payment.label}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              {payment.cardLast4 && `${payment.cardBrand} ending in ${payment.cardLast4}`}
              {payment.walletNumber && `Mobile account ${payment.walletNumber}`}
              {payment.id === 'cod' && `Collect ${formatPrice(totals.total)} on delivery`}
              {statusId === 'pending_payment' && paymentStatus === 'unpaid' && payment.id !== 'cod' && 'The customer hasn’t finished paying yet'}
            </p>
            {payment.transactionId && (
              <dl className="mt-3 space-y-1.5 rounded-md bg-page px-3 py-2.5 text-[12.5px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Transaction</dt>
                  <dd className="break-all text-right font-mono text-ink">{payment.transactionId}</dd>
                </div>
                {payment.paidAt && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Paid</dt>
                    <dd className="text-right text-ink">{formatOrderDateTime(payment.paidAt)}</dd>
                  </div>
                )}
              </dl>
            )}
            {paymentStatus === 'unpaid' && statusId !== 'cancelled' && (
              <button
                type="button"
                onClick={() => save({ paymentStatus: 'paid' }, 'Marked as paid.')}
                disabled={saving}
                className={`${adminButton.secondary} mt-4 w-full print:hidden`}
              >
                Mark as paid
              </button>
            )}
            {paymentStatus === 'paid' && statusId === 'cancelled' && (
              <button
                type="button"
                onClick={() => save({ paymentStatus: 'refunded' }, 'Marked as refunded.')}
                disabled={saving}
                className={`${adminButton.secondary} mt-4 w-full print:hidden`}
              >
                Mark as refunded
              </button>
            )}
          </Panel>

          <PaymentAttempts order={order} />

          <Panel title="Customer">
            <Link to={getCustomerPath(contact.email)} className="text-[14px] font-semibold text-ink hover:text-olive">
              {getCustomerName(order)}
            </Link>
            <p className="text-[12.5px] text-muted">
              {customerOrders} order{customerOrders === 1 ? '' : 's'} with this email ·{' '}
              <Link to={getCustomerPath(contact.email)} className="font-medium text-ink underline underline-offset-2 hover:text-olive">
                View customer
              </Link>
            </p>
            <ul className="mt-3 space-y-2 text-[13.5px]">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-muted" />
                <a href={`mailto:${contact.email}`} className="truncate text-ink hover:text-olive">
                  {contact.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-muted" />
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="text-ink hover:text-olive">
                  {contact.phone}
                </a>
              </li>
            </ul>
          </Panel>

          <Panel title="Delivery">
            <p className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
              <span>
                {address.firstName} {address.lastName}
                <br />
                {address.address}
                {address.apartment && `, ${address.apartment}`}
                <br />
                {address.city}
                {address.province && `, ${address.province}`} {address.postalCode}
                <br />
                {address.country}
              </span>
            </p>
            <p className="mt-3 flex gap-2.5 text-[13.5px] text-ink">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
              <span>
                {delivery.label} · {delivery.cost === 0 ? 'Free' : formatPrice(delivery.cost)}
                <span className="block text-[12.5px] text-muted">Estimated {delivery.eta}</span>
              </span>
            </p>
            {order.notes && (
              <p className="mt-3 rounded-md bg-page px-3 py-2.5 text-[13px] text-ink">
                <span className="font-medium">Customer note:</span> {order.notes}
              </p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}