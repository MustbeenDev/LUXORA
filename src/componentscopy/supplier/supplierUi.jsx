/** Shared look for the Supplier Portal pages (same palette as SupplierPortal.jsx). */
import { AlertCircle, ChevronLeft, ChevronRight, LoaderCircle, RefreshCw } from 'lucide-react';

export const inputClass =
  'w-full rounded-xl border border-[#EBDDD1] bg-white px-4 py-2.5 text-sm text-[#0B0B0B] outline-none transition placeholder:text-stone-400 focus:border-[#FF8A00] focus:ring-4 focus:ring-orange-500/10';

export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF8A00] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#B85000] disabled:cursor-not-allowed disabled:opacity-50';

export const secondaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-[#EBDDD1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B0B0B] transition hover:border-[#FF8A00] hover:text-[#B85000] disabled:cursor-not-allowed disabled:opacity-50';

export const panelClass =
  'overflow-hidden rounded-2xl border border-[#EBDDD1] bg-white shadow-sm shadow-stone-900/[0.03]';

const STATUS_STYLES = {
  delivered: 'bg-green-50 text-green-700 ring-1 ring-green-200',
  approved: 'bg-green-50 text-green-700 ring-1 ring-green-200',
  active: 'bg-green-50 text-green-700 ring-1 ring-green-200',
  paid: 'bg-green-50 text-green-700 ring-1 ring-green-200',
  shipped: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  processing: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  partial: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  unpaid: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
  rejected: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  cancelled: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  inactive: 'bg-stone-100 text-stone-600 ring-1 ring-stone-200',
};

export function StatusPill({ status }) {
  const value = String(status || 'pending').toLowerCase();
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold capitalize ${STATUS_STYLES[value] || STATUS_STYLES.inactive}`}>
      {value.replaceAll('_', ' ')}
    </span>
  );
}

export function PageHeading({ eyebrow, title, description, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="text-[10px] font-bold tracking-[1.8px] text-[#B85000]">{eyebrow}</p>}
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#0B0B0B] sm:text-[34px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-[#5C5753]">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function StatTile({ title, value, note, icon: Icon, tone = 'default' }) {
  const tones = {
    default: 'bg-[#F6E9DE] text-[#7F1D2D]',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
    indigo: 'bg-indigo-50 text-indigo-700',
  };
  return (
    <div className="rounded-xl border border-[#EBDDD1] bg-white p-4 transition hover:border-[#FF8A00]/50 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] text-[#5C5753]">{title}</span>
        {Icon && (
          <span className={`flex h-8 w-8 items-center justify-center rounded-full ${tones[tone]}`}>
            <Icon size={16} />
          </span>
        )}
      </div>
      <strong className="mt-2 block break-words text-2xl font-semibold tracking-tight text-[#0B0B0B]">{value}</strong>
      {note && <p className="mt-1 text-xs text-[#77736A]">{note}</p>}
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-stone-500" role="status">
      <LoaderCircle className="animate-spin text-[#FF8A00]" size={20} /> {label}
    </div>
  );
}

export function ErrorBox({ message, retry }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
      <span className="flex items-center gap-2"><AlertCircle size={16} /> {message || 'Something went wrong.'}</span>
      {retry && (
        <button type="button" onClick={retry} className="inline-flex items-center gap-1.5 font-semibold">
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  );
}

export function Notice({ children }) {
  if (!children) return null;
  return <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800" role="status">{children}</div>;
}

export function EmptyRow({ icon: Icon, title, text }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF8A00]">
          <Icon size={24} />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#0B0B0B]">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-xs text-stone-400">{text}</p>}
    </div>
  );
}

export function Pager({ page, totalPages, total, onChange }) {
  if (!totalPages || totalPages <= 1) {
    return total !== undefined ? <p className="border-t border-[#F2EAE3] px-5 py-3 text-xs text-stone-400">{total} result{total === 1 ? '' : 's'}</p> : null;
  }
  return (
    <div className="flex items-center justify-between border-t border-[#F2EAE3] px-5 py-3 text-xs text-stone-500">
      <span>Page {page} of {totalPages}{total !== undefined ? ` · ${total} results` : ''}</span>
      <span className="flex gap-2">
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EBDDD1] disabled:opacity-40">
          <ChevronLeft size={16} />
        </button>
        <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EBDDD1] disabled:opacity-40">
          <ChevronRight size={16} />
        </button>
      </span>
    </div>
  );
}
