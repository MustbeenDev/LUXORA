import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { fetchOrderPayments } from '../../services/paymentService';
import { formatPrice } from '../../utils/format';
import { formatOrderDateTime } from '../../utils/orders';
import { Panel } from './AdminUI';

const METHOD_LABELS = { card: 'Card', jazzcash: 'JazzCash', easypaisa: 'Easypaisa' };
const OPEN_STATES = ['open', 'authenticating', 'waiting'];

const STATUS = {
  open: { label: 'Open', className: 'bg-gold/15 text-ink' },
  authenticating: { label: 'Waiting for code', className: 'bg-gold/15 text-ink' },
  waiting: { label: 'Waiting for approval', className: 'bg-gold/15 text-ink' },
  paid: { label: 'Paid', className: 'bg-olive/10 text-olive' },
  refunded: { label: 'Refunded', className: 'bg-line text-muted' },
  failed: { label: 'Failed', className: 'bg-line text-ink' },
  cancelled: { label: 'Cancelled', className: 'bg-line text-muted' },
  expired: { label: 'Expired', className: 'bg-line text-muted' },
};

/** A page left open past its time is closed by the server the next time it's opened — show it as expired already. */
function statusOf(payment) {
  if (payment.refundedAt) return 'refunded';
  if (OPEN_STATES.includes(payment.status) && new Date(payment.expiresAt) < new Date()) return 'expired';
  return payment.status;
}

const paidWith = (payment) => {
  if (payment.card?.last4) return `${payment.card.brand} •••• ${payment.card.last4}`;
  return payment.walletNumber ?? '';
};

/**
 * Admin → order: every LUXORA Pay page opened for the order (test mode) — what the customer tried,
 * why it failed and the transaction ID when it was paid. Reloads when the order's status changes.
 */
export default function PaymentAttempts({ order }) {
  const { id: orderId, status, paymentStatus, payment } = order;
  const key = `${orderId}|${status}|${paymentStatus}`;
  const [result, setResult] = useState(null); // { key, payments, error }

  useEffect(() => {
    let active = true;
    fetchOrderPayments(orderId)
      .then((payments) => active && setResult({ key, payments, error: '' }))
      .catch((error) => active && setResult({ key, payments: [], error: error.message }));
    return () => {
      active = false;
    };
  }, [orderId, key]);

  const current = result?.key === key ? result : null;
  const payments = current?.payments ?? result?.payments ?? [];
  // Cash on delivery and sample orders never open a payment page — no panel unless there is something to show.
  if (current && !current.error && payments.length === 0 && (payment.id === 'cod' || order.demo)) return null;

  return (
    <Panel
      title="Payment attempts"
      description="LUXORA Pay · test mode"
      className="print:hidden"
      action={!current && <LoaderCircle className="h-4 w-4 animate-spin text-muted" aria-label="Loading payment attempts" />}
    >
      {current?.error && (
        <p role="alert" className="text-[13px] text-ink">
          Couldn’t load the payment attempts: {current.error}
        </p>
      )}
      {current && !current.error && payments.length === 0 && (
        <p className="text-[13px] text-muted">No payment page has been opened for this order yet.</p>
      )}
      {payments.length > 0 && (
        <ul className="space-y-4">
          {payments.map((attempt) => {
            const state = STATUS[statusOf(attempt)] ?? { label: attempt.status, className: 'bg-line text-muted' };
            return (
              <li key={attempt.id} className="rounded-md border border-line p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-[13.5px] font-medium text-ink">
                    {METHOD_LABELS[attempt.method] ?? attempt.method}
                    {paidWith(attempt) && <span className="font-normal text-muted"> · {paidWith(attempt)}</span>}
                  </p>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${state.className}`}>{state.label}</span>
                </div>
                <p className="mt-0.5 text-[12px] text-muted">
                  {formatOrderDateTime(attempt.createdAt)} · {formatPrice(attempt.amount)}
                </p>
                {attempt.transactionId && (
                  <p className="mt-1.5 break-all text-[12.5px] text-ink">
                    Transaction <span className="font-mono">{attempt.transactionId}</span>
                  </p>
                )}
                {attempt.lastError && attempt.status !== 'paid' && (
                  <p className="mt-1.5 text-[12.5px] text-ink">Last error: {attempt.lastError}</p>
                )}
                {attempt.events?.length > 0 && (
                  <details className="group mt-2">
                    <summary className="cursor-pointer list-none text-[12px] font-medium text-muted hover:text-ink">
                      <span className="group-open:hidden">Show steps ({attempt.events.length})</span>
                      <span className="hidden group-open:inline">Hide steps</span>
                    </summary>
                    <ol className="mt-2 space-y-1.5 border-l border-line pl-3">
                      {attempt.events.map((event, index) => (
                        <li key={`${event.at}-${index}`} className="text-[12px] leading-snug">
                          <span className="block text-ink">{event.text}</span>
                          <span className="text-muted">{formatOrderDateTime(event.at)}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-2 font-mono text-[11px] text-muted">{attempt.id}</p>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}