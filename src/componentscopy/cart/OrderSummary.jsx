import { ArrowRight, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { RETURN_DAYS } from '../../data/productDetails';
import { useShop } from '../../hooks/useShop';
import { formatPrice } from '../../utils/format';
import CouponForm from './CouponForm';

function Row({ label, children, className = '' }) {
  return (
    <div className={`flex items-center justify-between gap-4 text-[13.5px] ${className}`}>
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

/** Totals, coupon and checkout button (sticky on desktop). */
export default function OrderSummary() {
  const { cartTotals } = useShop();
  const { subtotal, itemCount, discount, couponActive, coupon, shipping, total, savings } = cartTotals;

  return (
    <aside
      aria-label="Order summary"
      className="rounded-md border border-line bg-card p-5 sm:p-6 lg:sticky lg:top-[86px] lg:self-start"
    >
      <h2 className="font-serif text-[24px] leading-none text-ink">Order Summary</h2>

      <dl className="mt-5 space-y-3">
        <Row label={`Subtotal (${itemCount} item${itemCount === 1 ? '' : 's'})`}>{formatPrice(subtotal)}</Row>
        {couponActive && discount > 0 && (
          <Row label={`Discount (${coupon.code})`}>
            <span className="text-olive">−{formatPrice(discount)}</span>
          </Row>
        )}
        <Row label="Shipping">
          {shipping === 0 ? <span className="text-olive">Free</span> : formatPrice(shipping)}
        </Row>
      </dl>

      <div className="my-5 border-t border-line" />

      <dl>
        <div className="flex items-end justify-between gap-4">
          <dt className="text-[15px] font-semibold text-ink">Total</dt>
          <dd className="text-[24px] font-bold leading-none text-ink">{formatPrice(total)}</dd>
        </div>
      </dl>
      <p className="mt-1.5 text-right text-[11.5px] text-muted">Taxes calculated at checkout</p>

      {(savings > 0 || discount > 0) && (
        <p className="mt-4 rounded-md bg-olive/10 px-3 py-2 text-center text-[12.5px] font-medium text-olive">
          You’re saving {formatPrice(savings + (couponActive ? discount : 0))} on this order
        </p>
      )}

      <div className="mt-5 border-t border-line pt-5">
        <CouponForm />
      </div>

      {/* 👉 /checkout is the next page to build */}
      <Link
        to="/checkout"
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive"
      >
        <Lock className="h-4 w-4" strokeWidth={2} />
        Proceed to Checkout
        <ArrowRight className="h-4 w-4" />
      </Link>
      <Link
        to="/#products"
        className="mt-3 block text-center text-[13px] font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
      >
        Continue Shopping
      </Link>

      <ul className="mt-6 space-y-2.5 border-t border-line pt-5 text-[12.5px] text-muted">
        <li className="flex items-center gap-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 text-olive" strokeWidth={1.8} />
          Secure checkout
        </li>
        <li className="flex items-center gap-2.5">
          <RotateCcw className="h-4 w-4 shrink-0 text-olive" strokeWidth={1.8} />
          {RETURN_DAYS}-day easy returns
        </li>
      </ul>
    </aside>
  );
}