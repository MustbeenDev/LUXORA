import { useState } from 'react';
import { ChevronDown, ShoppingBag } from 'lucide-react';
import { useShop } from '../../hooks/useShop';
import { formatPrice } from '../../utils/format';
import { getEffectivePrice } from '../../utils/offers';
import CouponForm from '../cart/CouponForm';
import ImageWithFallback from '../common/ImageWithFallback';

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 text-[13.5px]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

/**
 * Items + totals. Collapsible on phones ("Show order summary"), always open and sticky on desktop.
 */
export default function CheckoutSummary({ shipping, total }) {
  const { cartItems, cartTotals } = useShop();
  const [open, setOpen] = useState(false);
  const { subtotal, itemCount, discount, couponActive, coupon } = cartTotals;

  return (
    <aside
      aria-label="Order summary"
      className="rounded-md border border-line bg-card lg:sticky lg:top-[86px] lg:self-start"
    >
      {/* Phone toggle */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="checkout-summary-body"
        className="flex w-full items-center justify-between gap-3 px-5 py-4 lg:hidden"
      >
        <span className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
          <ShoppingBag className="h-4 w-4" strokeWidth={1.8} />
          {open ? 'Hide' : 'Show'} order summary
          <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </span>
        <span className="text-[16px] font-bold text-ink">{formatPrice(total)}</span>
      </button>

      <div
        id="checkout-summary-body"
        className={`${open ? 'block' : 'hidden'} border-t border-line p-5 sm:p-6 lg:block lg:border-t-0`}
      >
        <h2 className="hidden font-serif text-[24px] leading-none text-ink lg:block">Order Summary</h2>

        <ul className="space-y-4 lg:mt-5">
          {cartItems.map((item) => (
            <li key={item.key} className="flex items-center gap-3">
              <div className="relative shrink-0">
                <ImageWithFallback
                  src={item.product.image}
                  alt={item.product.name}
                  showLabel={false}
                  className="h-14 w-[72px] rounded-md border border-line"
                />
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10.5px] font-semibold text-white">
                  {item.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">{item.product.name}</p>
                <p className="text-[11.5px] text-muted">Finish: {item.finishLabel}</p>
              </div>
              <span className="shrink-0 text-[13px] font-semibold text-ink">
                {formatPrice(getEffectivePrice(item.product) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-line pt-5">
          <CouponForm />
        </div>

        <dl className="mt-4 space-y-3 border-t border-line pt-5">
          <Row label={`Subtotal (${itemCount} item${itemCount === 1 ? '' : 's'})`}>{formatPrice(subtotal)}</Row>
          {couponActive && discount > 0 && (
            <Row label={`Discount (${coupon.code})`}>
              <span className="text-olive">−{formatPrice(discount)}</span>
            </Row>
          )}
          <Row label="Shipping">{shipping === 0 ? <span className="text-olive">Free</span> : formatPrice(shipping)}</Row>
        </dl>

        <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-5">
          <span className="text-[15px] font-semibold text-ink">Total</span>
          <span className="text-[24px] font-bold leading-none text-ink">{formatPrice(total)}</span>
        </div>
        <p className="mt-1.5 text-right text-[11.5px] text-muted">Prices in USD</p>
      </div>
    </aside>
  );
}