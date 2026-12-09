import { useState } from 'react';
import { Check, FlaskConical, LoaderCircle, Send, Smartphone, X } from 'lucide-react';
import { BRAND } from '../../data/siteConfig';
import { formatPrice } from '../../utils/format';
import { digitsOnly, formatCountdown, formatWalletNumber, validateWalletForm } from '../../utils/payment';
import { TextField } from '../checkout/FormFields';

const LABELS = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa' };

/**
 * Mobile account number (+ the last 6 CNIC digits for JazzCash). Calls onSubmit({ method, number, cnic });
 * the server sends the payment request to the customer's app.
 */
export function WalletForm({ method, amount, suggestion, busy, serverErrors, onEdit, onSubmit }) {
  const [form, setForm] = useState({ walletNumber: suggestion, cnic: '' });
  const [errors, setErrors] = useState({});
  const label = LABELS[method];

  const shown = { ...serverErrors };
  Object.entries(errors).forEach(([field, message]) => {
    if (message) shown[field] = message;
  });

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    onEdit(field);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validateWalletForm(form, method);
    setErrors(nextErrors);
    const first = ['walletNumber', 'cnic'].find((field) => nextErrors[field]);
    if (first) {
      document.getElementById(`pay-${first}`)?.focus();
      return;
    }
    onSubmit({ method, number: digitsOnly(form.walletNumber), cnic: method === 'jazzcash' ? form.cnic : '' });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label={`${label} details`}>
      <TextField
        idPrefix="pay"
        name="walletNumber"
        label={`${label} mobile number`}
        value={form.walletNumber}
        error={shown.walletNumber}
        onChange={(event) => update('walletNumber', formatWalletNumber(event.target.value))}
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        placeholder="03XX-XXXXXXX"
      />
      {method === 'jazzcash' && (
        <TextField
          idPrefix="pay"
          name="cnic"
          label="Last 6 digits of your CNIC"
          value={form.cnic}
          error={shown.cnic}
          onChange={(event) => update('cnic', digitsOnly(event.target.value).slice(0, 6))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 123456"
        />
      )}
      <button
        type="submit"
        disabled={busy}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14.5px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
      >
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-4 w-4" />}
        {busy ? 'Sending request…' : `Send payment request · ${formatPrice(amount)}`}
      </button>
      <p className="text-center text-[12px] leading-relaxed text-muted">
        You’ll get a notification from {label} on this number. Approve it to pay {BRAND.name}.
      </p>
    </form>
  );
}

/** "Approve the payment on your phone" — with a test phone that approves or declines it. */
export function WalletWaitingStep({ payment, secondsLeft, busy, onApprove, onDecline, onBack }) {
  const label = LABELS[payment.method];
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center text-center">
        <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-olive/15 text-olive">
          <span className="absolute inset-0 animate-ping rounded-full bg-olive/15" aria-hidden="true" />
          <Smartphone className="relative h-7 w-7" strokeWidth={1.7} />
        </span>
        <h2 className="mt-4 font-serif text-[24px] text-ink">Approve the payment in your {label} app</h2>
        <p className="mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-muted">
          We sent a payment request of <span className="font-semibold text-ink">{formatPrice(payment.amount)}</span> to{' '}
          <span className="font-semibold text-ink">{payment.walletNumber}</span>. Open the notification or the {label} app and
          approve it.
        </p>
        <p className="mt-3 flex items-center gap-2 text-[13px] text-ink" role="status">
          <LoaderCircle className="h-4 w-4 animate-spin text-olive" />
          Waiting for approval · <span className="tabular-nums">{formatCountdown(secondsLeft)}</span>
        </p>
      </div>

      {/* In real life this happens on the customer's phone. */}
      <div className="rounded-lg border border-dashed border-gold bg-gold/10 p-4" aria-label="Test phone">
        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink">
          <FlaskConical className="h-3.5 w-3.5 text-gold" />
          Test phone · {payment.walletNumber}
        </p>
        <div className="mt-3 rounded-md border border-line bg-card p-4">
          <p className="text-[12px] text-muted">{label} · payment request</p>
          <p className="mt-1 text-[14px] text-ink">
            {BRAND.name} is asking for <span className="font-semibold">{formatPrice(payment.amount)}</span> for order #{payment.orderId}.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDecline}
              disabled={busy}
              className="flex h-10 items-center justify-center gap-1.5 rounded-md border border-line bg-card text-[13px] font-medium text-ink hover:border-ink disabled:opacity-60"
            >
              <X className="h-4 w-4" />
              Decline
            </button>
            <button
              type="button"
              onClick={onApprove}
              disabled={busy}
              className="flex h-10 items-center justify-center gap-1.5 rounded-md bg-olive text-[13px] font-semibold text-white hover:bg-ink disabled:opacity-60"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Approve
            </button>
          </div>
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
          Test mode: these buttons do what the customer would do in the {label} app.
        </p>
      </div>

      <button
        type="button"
        onClick={onBack}
        disabled={busy}
        className="mx-auto block text-[13px] font-medium text-muted underline underline-offset-4 hover:text-ink"
      >
        Change number or payment method
      </button>
    </div>
  );
}