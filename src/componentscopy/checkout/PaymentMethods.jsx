import { Banknote, CreditCard, Lock, Smartphone, Wallet } from 'lucide-react';
import { CARD_BRANDS, PAYMENT_METHODS } from '../../data/checkoutOptions';
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  formatWalletNumber,
} from '../../utils/checkout';
import { formatPrice } from '../../utils/format';
import { CheckoutSection, TextField } from './FormFields';

const ICONS = { card: CreditCard, jazzcash: Smartphone, easypaisa: Wallet, cod: Banknote };

/** Small text badges for the accepted card networks; the detected one is highlighted. */
function CardBrandBadges({ activeId }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Accepted cards">
      {CARD_BRANDS.map((brand) => (
        <li
          key={brand.id}
          className={`rounded border px-1.5 py-0.5 text-[10.5px] font-semibold tracking-wide transition-colors ${
            activeId === brand.id
              ? 'border-ink bg-ink text-white'
              : activeId
                ? 'border-line text-muted/50'
                : 'border-line text-muted'
          }`}
        >
          {brand.short}
        </li>
      ))}
    </ul>
  );
}

function CardForm({ form, errors, onChange }) {
  const brand = detectCardBrand(form.cardNumber);

  return (
    <div className="space-y-4">
      <CardBrandBadges activeId={brand?.id} />
      <TextField
        name="cardNumber"
        label="Card number"
        value={form.cardNumber}
        error={errors.cardNumber}
        onChange={(event) => onChange('cardNumber', formatCardNumber(event.target.value))}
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
        name="cardName"
        label="Name on card"
        value={form.cardName}
        error={errors.cardName}
        onChange={(event) => onChange('cardName', event.target.value)}
        autoComplete="cc-name"
        placeholder="As printed on the card"
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          name="cardExpiry"
          label="Expiry date"
          value={form.cardExpiry}
          error={errors.cardExpiry}
          onChange={(event) => onChange('cardExpiry', formatExpiry(event.target.value))}
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/YY"
        />
        <TextField
          name="cardCvc"
          label="Security code (CVC)"
          value={form.cardCvc}
          error={errors.cardCvc}
          onChange={(event) =>
            onChange('cardCvc', event.target.value.replace(/\D/g, '').slice(0, brand?.cvc ?? 4))
          }
          inputMode="numeric"
          autoComplete="cc-csc"
          placeholder={brand?.cvc === 4 ? '4 digits' : '3 digits'}
        />
      </div>
      <p className="flex items-center gap-2 text-[12px] text-muted">
        <Lock className="h-3.5 w-3.5 text-olive" />
        Card details are not stored on this site.
      </p>
    </div>
  );
}

function WalletForm({ method, form, errors, onChange }) {
  return (
    <div className="space-y-3">
      <TextField
        name="walletNumber"
        label={`${method.label} mobile number`}
        value={form.walletNumber}
        error={errors.walletNumber}
        onChange={(event) => onChange('walletNumber', formatWalletNumber(event.target.value))}
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        placeholder="03XX-XXXXXXX"
      />
      <p className="text-[12px] leading-relaxed text-muted">
        After you place the order, approve the payment request in your {method.label} app to confirm it.
      </p>
    </div>
  );
}

/** Step 4: payment method + the matching form. */
export default function PaymentMethods({ form, errors, onChange, total }) {
  return (
    <CheckoutSection step={4} title="Payment">
      <div className="space-y-3" role="radiogroup" aria-label="Payment method">
        {PAYMENT_METHODS.map((method) => {
          const selected = form.payment === method.id;
          const Icon = ICONS[method.id] ?? CreditCard;

          return (
            <div
              key={method.id}
              className={`overflow-hidden rounded-md border transition-colors ${
                selected ? 'border-ink' : 'border-line hover:border-muted/50'
              }`}
            >
              <label className={`flex cursor-pointer items-center gap-4 px-4 py-3.5 ${selected ? 'bg-page' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value={method.id}
                  checked={selected}
                  onChange={() => onChange('payment', method.id)}
                  className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--text-primary)]"
                />
                <Icon className="h-5 w-5 shrink-0 text-olive" strokeWidth={1.7} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold text-ink">{method.label}</span>
                  <span className="block text-[12px] text-muted">{method.description}</span>
                </span>
              </label>

              {selected && (
                <div className="border-t border-line px-4 py-4 sm:px-5">
                  {method.id === 'card' && <CardForm form={form} errors={errors} onChange={onChange} />}
                  {(method.id === 'jazzcash' || method.id === 'easypaisa') && (
                    <WalletForm method={method} form={form} errors={errors} onChange={onChange} />
                  )}
                  {method.id === 'cod' && (
                    <p className="text-[13px] leading-relaxed text-muted">
                      Please keep <span className="font-semibold text-ink">{formatPrice(total)}</span> ready when
                      your order arrives. Our delivery team will collect the payment at your door.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </CheckoutSection>
  );
}