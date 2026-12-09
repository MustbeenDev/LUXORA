/** Small building blocks shared by the admin pages. */
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import {
  PAYMENT_STATUS_LABELS,
  STATUS_BADGE_CLASSES,
  getOrderStatus,
  getPaymentStatus,
} from '../../utils/orders';

export function AdminPageHeader({ title, description, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
      <div className="min-w-0">
        {children}
        <h1 className="font-serif text-[30px] leading-tight text-ink sm:text-[34px]">{title}</h1>
        {description && <p className="mt-1 text-[14px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

/** White panel with an optional title row. */
export function Panel({ title, description, action, className = '', bodyClassName = 'p-5', children, ...props }) {
  return (
    <section className={`rounded-lg border border-line bg-card ${className}`} {...props}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
            {description && <p className="text-[12.5px] text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, change, hint, icon: Icon }) {
  const down = change != null && change < 0;
  return (
    <div className="rounded-lg border border-line bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {Icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sand text-olive">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </span>
        )}
      </div>
      <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight text-ink">{value}</p>
      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
        {change != null && (
          <span className={`inline-flex items-center font-semibold ${down ? 'text-gold' : 'text-olive'}`}>
            {down ? <ArrowDownRight className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
            {Math.abs(change).toFixed(0)}%
          </span>
        )}
        {hint}
      </p>
    </div>
  );
}

const BADGE_SIZES = {
  md: 'px-2.5 py-1 text-[11.5px]',
  sm: 'px-2 py-0.5 text-[11px]',
};

function Badge({ tone, size = 'md', className = '', children }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full font-medium ${BADGE_SIZES[size]} ${STATUS_BADGE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function OrderStatusBadge({ order, size, className }) {
  const status = getOrderStatus(order);
  return (
    <Badge tone={status.tone} size={size} className={className}>
      {status.label}
    </Badge>
  );
}

const PAYMENT_TONES = { paid: 'olive', unpaid: 'gold', refunded: 'muted' };

export function PaymentBadge({ order, size, className }) {
  const status = getPaymentStatus(order);
  return (
    <Badge tone={PAYMENT_TONES[status]} size={size} className={className}>
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

/** Centered message for empty lists. */
export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sand">
          <Icon className="h-6 w-6 text-ink" strokeWidth={1.5} />
        </span>
      )}
      <h3 className="mt-4 font-serif text-[22px] text-ink">{title}</h3>
      {text && <p className="mt-1.5 max-w-sm text-[13.5px] text-muted">{text}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}