import { Truck } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD } from '../../data/productDetails';
import { formatPrice } from '../../utils/format';

/** "Add $35.00 more for free delivery" with a progress bar. */
export default function FreeShippingProgress({ subtotal, amountRemaining, freeShipping }) {
  const percent = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="rounded-md border border-line bg-card px-4 py-3.5">
      <p className="flex items-center gap-2.5 text-[13px] text-ink">
        <Truck className="h-[18px] w-[18px] shrink-0 text-olive" strokeWidth={1.7} />
        {freeShipping ? (
          <span>
            <span className="font-semibold">You’ve unlocked free delivery!</span>
          </span>
        ) : (
          <span>
            Add <span className="font-semibold">{formatPrice(amountRemaining)}</span> more for{' '}
            <span className="font-semibold">free delivery</span>.
          </span>
        )}
      </p>
      <div
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-sand"
        role="progressbar"
        aria-label="Progress to free delivery"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(freeShipping ? 100 : percent)}
      >
        <div
          className="h-full rounded-full bg-olive transition-[width] duration-500"
          style={{ width: `${freeShipping ? 100 : percent}%` }}
        />
      </div>
    </div>
  );
}