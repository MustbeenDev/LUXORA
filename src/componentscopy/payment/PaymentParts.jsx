import { CircleAlert, Clock, CreditCard, FlaskConical, Lock, Smartphone, Wallet } from 'lucide-react';
import { GATEWAY_NAME, TEST_CARDS, TEST_OTP } from '../../data/testPayments';
import { BRAND } from '../../data/siteConfig';
import { formatPrice } from '../../utils/format';
import { formatCountdown } from '../../utils/payment';

/** Top bar of the payment page. */
export function PaymentHeader() {
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <p className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white">
            <Lock className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="leading-tight">
            <span className="block font-serif text-[19px] text-ink">{GATEWAY_NAME}</span>
            <span className="block text-[11.5px] text-muted">Secure payment</span>
          </span>
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white">
          <FlaskConical className="h-3.5 w-3.5" />
          Test mode
        </span>
      </div>
    </header>
  );
}

/** What is being paid: merchant, amount, order number, items and the time left. */
export function OrderSummary({ data, secondsLeft }) {
  const { payment, order } = data;
  const stillOpen = ['open', 'authenticating', 'waiting'].includes(payment.status);
  return (
    <section aria-label="Order summary" className="rounded-lg border border-line bg-card p-5 sm:p-6">
      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-gold">Pay {BRAND.name}</p>
      <p className="mt-1 font-serif text-[40px] leading-none text-ink">{formatPrice(payment.amount)}</p>
      <p className="mt-2 text-[13px] text-muted">
        Order <span className="font-semibold text-ink">#{payment.orderId}</span>
        {order?.email && <> · {order.email}</>}
      </p>

      {order && (
        <details className="group mt-5 border-t border-line pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-medium text-ink">
            {order.items.reduce((sum, item) => sum + item.quantity, 0)} item(s)
            <span className="text-[12px] text-muted group-open:hidden">Show</span>
            <span className="hidden text-[12px] text-muted group-open:inline">Hide</span>
          </summary>
          <ul className="mt-3 space-y-2 text-[13px]">
            {order.items.map((item) => (
              <li key={`${item.name}-${item.finishLabel}`} className="flex justify-between gap-3">
                <span className="min-w-0 text-ink">
                  {item.name}
                  <span className="block text-[12px] text-muted">
                    {item.finishLabel} · Qty {item.quantity}
                  </span>
                </span>
                <span className="shrink-0 text-ink">{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="text-ink">{formatPrice(order.totals.subtotal)}</dd>
            </div>
            {order.totals.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Discount ({order.totals.couponCode})</dt>
                <dd className="text-olive">−{formatPrice(order.totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Delivery</dt>
              <dd className="text-ink">{order.totals.shipping ? formatPrice(order.totals.shipping) : 'Free'}</dd>
            </div>
          </dl>
        </details>
      )}

      {stillOpen && (
        <p className="mt-5 flex items-center gap-2 rounded-md bg-page px-3 py-2.5 text-[12.5px] text-muted" role="timer" aria-live="off">
          <Clock className="h-4 w-4 shrink-0 text-gold" />
          This page closes in <span className="font-semibold tabular-nums text-ink">{formatCountdown(secondsLeft)}</span>
        </p>
      )}
    </section>
  );
}

/** Explains test mode and lists the test details (a click fills in a test card). */
export function TestModePanel({ onUseCard }) {
  return (
    <section aria-labelledby="test-mode-title" className="rounded-lg border border-dashed border-gold bg-gold/10 p-5 sm:p-6">
      <h2 id="test-mode-title" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <FlaskConical className="h-4 w-4 text-gold" />
        Test mode — no real money is charged
      </h2>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
        {GATEWAY_NAME} is this store’s test payment gateway. Real cards don’t work here; use these details:
      </p>
      <ul className="mt-3 divide-y divide-gold/20 text-[12.5px]">
        {TEST_CARDS.map((card) => (
          <li key={card.number} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block font-mono text-[12.5px] text-ink">{card.number}</span>
              <span className="text-muted">
                {card.brand} · {card.result}
              </span>
            </span>
            {onUseCard && (
              <button
                type="button"
                onClick={() => onUseCard(card)}
                className="shrink-0 rounded-md border border-ink px-2.5 py-1 text-[12px] font-medium text-ink hover:bg-ink hover:text-white"
              >
                Use
              </button>
            )}
          </li>
        ))}
      </ul>
      <dl className="mt-3 space-y-1.5 border-t border-gold/30 pt-3 text-[12.5px]">
        <div className="flex gap-2">
          <dt className="shrink-0 font-medium text-ink">Card code (OTP):</dt>
          <dd className="font-mono text-ink">{TEST_OTP}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 font-medium text-ink">Expiry / CVC:</dt>
          <dd className="text-muted">any future date · any 3 digits</dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 font-medium text-ink">JazzCash / Easypaisa:</dt>
          <dd className="text-muted">any 03XX number (JazzCash: any 6 CNIC digits), then approve or decline on the test phone</dd>
        </div>
      </dl>
    </section>
  );
}

const METHOD_TABS = [
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'jazzcash', label: 'JazzCash', icon: Smartphone },
  { id: 'easypaisa', label: 'Easypaisa', icon: Wallet },
];

/** Card / JazzCash / Easypaisa switch at the top of the payment form. */
export function MethodTabs({ value, onChange, disabled }) {
  return (
    <div role="tablist" aria-label="Payment method" className="grid grid-cols-3 gap-1 rounded-md border border-line bg-page p-1">
      {METHOD_TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          disabled={disabled}
          onClick={() => onChange(id)}
          className={`flex h-10 items-center justify-center gap-1.5 rounded text-[13px] font-medium disabled:cursor-not-allowed ${
            value === id ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'
          }`}
        >
          <Icon className="h-4 w-4" strokeWidth={1.8} />
          {label}
        </button>
      ))}
    </div>
  );
}

/** A failed payment or a problem talking to the gateway. */
export function PaymentError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
      <CircleAlert className="mt-px h-4 w-4 shrink-0 text-gold" />
      {message}
    </p>
  );
}

/** Big icon + title + text, for success and closed pages. */
export function ResultScreen({ icon: Icon, tone = 'olive', title, children }) {
  const tones = { olive: 'bg-olive text-white', gold: 'bg-gold text-white', muted: 'bg-sand text-ink' };
  return (
    <div className="flex flex-col items-center py-4 text-center">
      <span className={`flex h-16 w-16 items-center justify-center rounded-full ${tones[tone]}`}>
        <Icon className="h-8 w-8" strokeWidth={2} />
      </span>
      <h1 className="mt-5 font-serif text-[30px] leading-tight text-ink">{title}</h1>
      <div className="mt-2 w-full text-[14px] leading-relaxed text-muted">{children}</div>
    </div>
  );
}