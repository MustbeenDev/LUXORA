import { useEffect, useRef } from 'react';
import { TriangleAlert } from 'lucide-react';

/**
 * "Are you sure?" pop-up built on the browser's <dialog>, so focus stays inside it
 * and the Esc key closes it.
 */
export default function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', onConfirm, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="confirm-dialog-title"
      className="m-auto w-[min(440px,calc(100%-2rem))] rounded-lg bg-card p-0 text-ink shadow-2xl backdrop:bg-ink/50"
    >
      {open && (
        <div className="p-6">
          <div className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15">
              <TriangleAlert className="h-5 w-5 text-gold" strokeWidth={1.8} />
            </span>
            <div>
              <h2 id="confirm-dialog-title" className="text-[16px] font-semibold text-ink">
                {title}
              </h2>
              <div className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{children}</div>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="h-10 rounded-md border border-line px-4 text-[13px] font-medium text-ink hover:border-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="h-10 rounded-md bg-ink px-4 text-[13px] font-semibold text-white hover:bg-olive"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}