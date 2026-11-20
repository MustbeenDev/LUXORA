import { Truck, Zap } from 'lucide-react';
import { DELIVERY_METHODS } from '../../data/checkoutOptions';
import { getDeliveryCost, getEtaWindow } from '../../utils/checkout';
import { formatPrice } from '../../utils/format';
import { CheckoutSection } from './FormFields';

const ICONS = { standard: Truck, express: Zap };

/** Step 3: delivery method. */
export default function DeliveryOptions({ value, onChange, cartShipping }) {
  return (
    <CheckoutSection step={3} title="Delivery Method">
      <div className="space-y-3" role="radiogroup" aria-label="Delivery method">
        {DELIVERY_METHODS.map((method) => {
          const selected = method.id === value;
          const cost = getDeliveryCost(method.id, cartShipping);
          const Icon = ICONS[method.id] ?? Truck;

          return (
            <label
              key={method.id}
              className={`flex cursor-pointer items-center gap-4 rounded-md border px-4 py-3.5 transition-colors ${
                selected ? 'border-ink bg-page' : 'border-line hover:border-muted/50'
              }`}
            >
              <input
                type="radio"
                name="delivery"
                value={method.id}
                checked={selected}
                onChange={() => onChange(method.id)}
                className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--text-primary)]"
              />
              <Icon className="h-5 w-5 shrink-0 text-olive" strokeWidth={1.7} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-ink">{method.label}</span>
                <span className="block text-[12px] text-muted">
                  {method.days[0]}–{method.days[1]} business days · Arrives {getEtaWindow(method.days)}
                </span>
              </span>
              <span className={`shrink-0 text-[13.5px] font-semibold ${cost === 0 ? 'text-olive' : 'text-ink'}`}>
                {cost === 0 ? 'Free' : formatPrice(cost)}
              </span>
            </label>
          );
        })}
      </div>
    </CheckoutSection>
  );
}