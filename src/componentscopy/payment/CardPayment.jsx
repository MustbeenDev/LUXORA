import { useState } from 'react';
import { CreditCard, LoaderCircle, Lock, MessageSquareText, ShieldCheck } from 'lucide-react';
import { formatPrice } from '../../utils/format';
import { detectCardBrand, digitsOnly, formatCardNumber, formatExpiry, validateCardForm } from '../../utils/payment';
import { TextField } from '../checkout/FormFields';

const payButton =
  'flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14.5px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive';

/**
 * Card details. Calls onSubmit({ number, name, expiry, cvc }); the server answers with the next step.
 * `card` (picked in the test-mode box) fills the form. `serverErrors` are the server's field errors;
 * onEdit(field) clears one when the customer changes that field.
 */
export function CardForm({ amount, card, defaultName, busy, serverErrors, onEdit, onSubmit }) {
  const [form, setForm] = useState({ cardNumber: '', cardName: defaultName, cardExpiry: '', cardCvc: '' });
  const [errors, setErrors] = useState({});
  // A test card chosen in the test-mode box fills the number, expiry and CVC once.
  const [filledFrom, setFilledFrom] = useState(null);
  if (card && card !== filledFrom) {
    setFilledFrom(card);
    setForm((prev) => ({ ...prev, cardNumber: card.number, cardExpiry: '12/34', cardCvc: '123', cardName: prev.cardName || 'Test Customer' }));
    setErrors({});
  }

  const shown = { ...serverErrors };
  Object.entries(errors).forEach(([field, message]) => {
    if (message) shown[field] = message;
  });
  const brand = detectCardBrand(form.cardNumber);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    onEdit(field);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validateCardForm(form);
    setErrors(nextErrors);
    const first = ['cardNumber', 'cardName', 'cardExpiry', 'cardCvc'].find((field) => nextErrors[field]);
    if (first) {
      document.getElementById(`pay-${first}`)?.focus();
      return;
    }
    onSubmit({ number: digitsOnly(form.cardNumber), name: form.cardName.trim(), expiry: form.cardExpiry, cvc: form.cardCvc });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label="Card details">
      <TextField
        idPrefix="pay"
        name="cardNumber"
        label="Card number"
        value={form.cardNumber}
        error={shown.cardNumber}
        onChange={(event) => update('cardNumber', formatCardNumber(event.target.value))}
        inputMode="numeric"
        autoComplete="cc-number"
        placeholder="1234 5678 9012 3456"
        trailing={
          brand ? (
            <span className="rounded bg-sand px-2 py-0.5 text-[11px] font-semibold text-ink">{brand.short}</span>
          ) : (
            <CreditCard className="h-4 w-4 text-muted" />
          )
        }
      />
      <TextField
        idPrefix="pay"
        name="cardName"
        label="Name on card"
        value={form.cardName}
        error={shown.cardName}
        onChange={(event) => update('cardName', event.target.value)}
        autoComplete="cc-name"
        placeholder="As printed on the card"
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          idPrefix="pay"
          name="cardExpiry"
          label="Expiry date"
          value={form.cardExpiry}
          error={shown.cardExpiry}
          onChange={(event) => update('cardExpiry', formatExpiry(event.target.value))}
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/YY"
        />
        <TextField
          idPrefix="pay"
          name="cardCvc"
          label="Security code (CVC)"
          value={form.cardCvc}
          error={shown.cardCvc}
          onChange={(event) => update('cardCvc', digitsOnly(event.target.value).slice(0, brand?.cvc ?? 4))}
          inputMode="numeric"
          autoComplete="cc-csc"
          placeholder={brand?.cvc === 4 ? '4 digits' : '3 digits'}
        />
      </div>
      <button type="submit" disabled={busy} className={payButton}>
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Lock className="h-4 w-4" />}
        {busy ? 'Contacting your bank…' : `Pay ${formatPrice(amount)}`}
      </button>
      <p className="flex items-center justify-center gap-2 text-[12px] text-muted">
        <ShieldCheck className="h-4 w-4 text-olive" />
        Your card is checked by your bank. Card details are never saved.
      </p>
    </form>
  );
}

/** 3-D Secure: the bank's one-time code. */
export function CardCodeStep({ amount, card, phoneEnding, busy, error, onEdit, onSubmit, onBack }) {
  const [code, setCode] = useState('');
  const [resent, setResent] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (busy) return;
    if (!/^\d{6}$/.test(code)) {
      setLocalError('Enter the 6-digit code.');
      document.getElementById('pay-code')?.focus();
      return;
    }
    setLocalError('');
    onSubmit(code);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label="Verify your card">
      <div className="flex items-start gap-3 rounded-md bg-page p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-olive/15 text-olive">
          <MessageSquareText className="h-5 w-5" />
        </span>
        <div className="text-[13px] leading-relaxed text-muted">
          <p className="text-[14px] font-semibold text-ink">Verify it’s you</p>
          <p>
            Your bank sent a 6-digit code by SMS to the phone number ending in{' '}
            <span className="font-semibold text-ink">{phoneEnding || '••••'}</span>. Enter it to pay{' '}
            <span className="font-semibold text-ink">{formatPrice(amount)}</span> with {card.brand} ending in {card.last4}.
          </p>
        </div>
      </div>
      <TextField
        idPrefix="pay"
        name="code"
        label="Verification code"
        value={code}
        error={localError || error}
        onChange={(event) => {
          setCode(digitsOnly(event.target.value).slice(0, 6));
          setLocalError('');
          onEdit('code');
        }}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="6-digit code"
      />
      <button type="submit" disabled={busy} className={payButton}>
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Lock className="h-4 w-4" />}
        {busy ? 'Verifying…' : `Verify and pay ${formatPrice(amount)}`}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <button
          type="button"
          onClick={() => setResent(true)}
          className="font-medium text-ink underline underline-offset-4 hover:text-olive"
        >
          Resend code
        </button>
        <button type="button" onClick={onBack} disabled={busy} className="font-medium text-muted underline underline-offset-4 hover:text-ink">
          Use a different card
        </button>
      </div>
      {resent && (
        <p role="status" className="text-[12.5px] text-olive">
          A new code is on its way.
        </p>
      )}
    </form>
  );
}