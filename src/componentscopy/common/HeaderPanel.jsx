import { X } from 'lucide-react';

/** Shared dropdown shell for the cart and wishlist panels in the navbar. */
export default function HeaderPanel({ title, count, onClose, footer, children, label }) {
  return (
    <div
      role="dialog"
      aria-label={label ?? title}
      className="absolute right-0 top-full z-50 mt-3 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-card text-left shadow-[0_24px_48px_-20px_rgba(36,35,31,0.3)]"
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="text-[14px] font-semibold text-ink">
          {title}
          {typeof count === 'number' && (
            <span className="ml-1.5 font-normal text-muted">({count})</span>
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-page hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="max-h-[340px] overflow-y-auto">{children}</div>

      {footer && <div className="border-t border-line bg-page/60 px-4 py-3">{footer}</div>}
    </div>
  );
}
