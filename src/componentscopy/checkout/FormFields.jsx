import { ChevronDown, CircleAlert } from 'lucide-react';

const fieldClasses = (hasError) =>
  `h-11 w-full rounded-md border bg-card px-3 text-[13.5px] text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/20 ${
    hasError ? 'border-gold' : 'border-line focus:border-gold'
  }`;

function Label({ htmlFor, label, optional }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] font-medium text-ink">
      {label}
      {optional && <span className="ml-1 font-normal text-muted">(optional)</span>}
    </label>
  );
}

export function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink">
      <CircleAlert className="h-3.5 w-3.5 shrink-0 text-gold" />
      {message}
    </p>
  );
}

/**
 * Labelled text input with an error message.
 * The element id is `${idPrefix}-${name}` (e.g. "checkout-email"), used for labels and error focus.
 */
export function TextField({
  name,
  label,
  error,
  optional = false,
  className = '',
  trailing,
  idPrefix = 'checkout',
  ...inputProps
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} optional={optional} />
      <div className="relative">
        <input
          id={id}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${fieldClasses(error)} ${trailing ? 'pr-24' : ''}`}
          {...inputProps}
        />
        {trailing && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">{trailing}</span>
        )}
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** Labelled native select with a custom chevron. */
export function SelectField({
  name,
  label,
  error,
  options,
  placeholder,
  className = '',
  idPrefix = 'checkout',
  ...selectProps
}) {
  const id = `${idPrefix}-${name}`;
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} />
      <div className="relative">
        <select
          id={id}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${fieldClasses(error)} cursor-pointer appearance-none pr-9`}
          {...selectProps}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** Numbered section card used for each checkout step. */
export function CheckoutSection({ step, title, children, aside }) {
  return (
    <section className="rounded-md border border-line bg-card p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 font-serif text-[22px] leading-none text-ink">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-[12px] font-semibold text-white">
            {step}
          </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}