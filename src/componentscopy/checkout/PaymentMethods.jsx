import { Banknote, CreditCard, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { CARD_BRANDS, PAYMENT_METHODS } from '../../data/checkoutOptions';
import { GATEWAY_NAME } from '../../data/testPayments';
import { formatPrice } from '../../utils/format';
import { CheckoutSection } from './FormFields';

const ICONS = { card: CreditCard, jazzcash: Smartphone, easypaisa: Wallet, cod: Banknote };

/** What happens after "Continue to Payment" — the details are entered on the payment page, not here. */
function NextStep({ children }) {
  return (
    <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-olive" />
      <span>{children}</span>
    </p>
  );
}

/** Step 4: payment method. Card and mobile-account details are entered on the payment page next. */
export default function PaymentMethods({ form, onChange, total }) {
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
                  {method.id === 'card' && (
                    <div className="space-y-3">
                      <ul className="flex flex-wrap gap-1.5" aria-label="Accepted cards">
                        {CARD_BRANDS.map((brand) => (
                          <li key={brand.id} className="rounded border border-line px-1.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-muted">
                            {brand.short}
                          </li>
                        ))}
                      </ul>
                      <NextStep>
                        Next, you’ll enter your card on <span className="font-semibold text-ink">{GATEWAY_NAME}</span>, our
                        secure payment page, and confirm it with the code your bank sends you. Card details are never saved.
                      </NextStep>
                    </div>
                  )}
                  {(method.id === 'jazzcash' || method.id === 'easypaisa') && (
                    <NextStep>
                      Next, enter your {method.label} mobile number on <span className="font-semibold text-ink">{GATEWAY_NAME}</span>{' '}
                      and approve the payment of <span className="font-semibold text-ink">{formatPrice(total)}</span> in your{' '}
                      {method.label} app.
                    </NextStep>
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