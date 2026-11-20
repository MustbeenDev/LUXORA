import { useState } from 'react';
import { CircleAlert, Tag, X } from 'lucide-react';
import { useShop } from '../../hooks/useShop';

/** Coupon input. Shows the applied code as a removable chip. */
export default function CouponForm() {
  const { cartTotals, applyCoupon, removeCoupon } = useShop();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = applyCoupon(code);
    if (result.ok) {
      setCode('');
      setError('');
    } else {
      setError(result.error);
    }
  };

  if (cartTotals.coupon) {
    return (
      <div>
        <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-olive/50 bg-olive/10 px-3 py-2.5">
          <p className="flex min-w-0 items-center gap-2 text-[12.5px] text-ink">
            <Tag className="h-4 w-4 shrink-0 text-olive" strokeWidth={1.8} />
            <span className="font-semibold">{cartTotals.coupon.code}</span>
            <span className="truncate text-muted">— {cartTotals.coupon.description}</span>
          </p>
          <button
            type="button"
            onClick={removeCoupon}
            aria-label={`Remove coupon ${cartTotals.coupon.code}`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted hover:bg-card hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {cartTotals.couponIssue && (
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink" role="status">
            <CircleAlert className="h-3.5 w-3.5 text-gold" />
            {cartTotals.couponIssue}
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="coupon-code" className="text-[13px] font-medium text-ink">
        Coupon code
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="coupon-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase());
            if (error) setError('');
          }}
          placeholder="Enter code"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby="coupon-message"
          className={`h-10 min-w-0 flex-1 rounded-md border bg-card px-3 text-[13px] uppercase tracking-wide text-ink placeholder:normal-case placeholder:tracking-normal placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/20 ${
            error ? 'border-gold' : 'border-line focus:border-gold'
          }`}
        />
        <button
          type="submit"
          className="h-10 shrink-0 rounded-md border border-ink px-4 text-[12.5px] font-semibold text-ink hover:bg-ink hover:text-white"
        >
          Apply
        </button>
      </div>
      <p id="coupon-message" role="status" aria-live="polite" className="mt-2 min-h-4 text-[12px]">
        {error ? (
          <span className="flex items-center gap-1.5 text-ink">
            <CircleAlert className="h-3.5 w-3.5 text-gold" />
            {error}
          </span>
        ) : (
          <span className="text-muted">
            New here? Use <span className="font-semibold text-ink">WELCOME15</span> for 15% off.
          </span>
        )}
      </p>
    </form>
  );
}