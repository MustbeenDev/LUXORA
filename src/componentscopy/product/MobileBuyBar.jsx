import { useEffect, useState } from 'react';
import { Check, ShoppingCart } from 'lucide-react';
import { formatPrice } from '../../utils/format';

/**
 * Sticky "Add to Cart" bar for phones/tablets. Appears once the main button has scrolled
 * up out of view and hides again when the footer is reached.
 */
export default function MobileBuyBar({ product, ctaRef, onAddToCart, justAdded, finishLabel }) {
  const [ctaPassed, setCtaPassed] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const cta = ctaRef.current;
    const footer = document.getElementById('footer');
    if (!cta || !('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === cta) {
          setCtaPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0);
        }
        if (entry.target === footer) setFooterVisible(entry.isIntersecting);
      });
    });
    observer.observe(cta);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, [ctaRef]);

  const visible = ctaPassed && !footerVisible;
  const stockQuantity = Number.isInteger(product.stockQuantity)
    ? product.stockQuantity
    : (product.inStock ? 25 : 0);
  const isAvailable = product.inStock !== false && stockQuantity > 0;

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 px-4 py-3 shadow-[0_-8px_24px_-16px_rgba(36,35,31,0.35)] backdrop-blur transition-transform duration-300 lg:hidden ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <div className="mx-auto flex max-w-[720px] items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-ink">{product.name}</p>
          <p className="text-[12px] text-muted">
            <span className="font-semibold text-ink">{formatPrice(product.price)}</span> · {finishLabel}
          </p>
        </div>
        {isAvailable ? (
          <button
            type="button"
            onClick={onAddToCart}
            className={`flex h-11 shrink-0 items-center gap-2 rounded-md px-5 text-[13px] font-semibold text-white ${
              justAdded ? 'bg-olive' : 'bg-ink'
            }`}
          >
            {justAdded ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            {justAdded ? 'Added' : 'Add to Cart'}
          </button>
        ) : (
          <span className="flex h-11 items-center rounded-md bg-sand px-5 text-[13px] font-semibold text-muted">
            Sold Out
          </span>
        )}
      </div>
    </div>
  );
}