import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { getPasswordStrength } from '../../utils/validation';
import { FieldError } from '../checkout/FormFields';

/** Password input with show/hide toggle and an optional strength meter. */
export default function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  autoComplete = 'current-password',
  showStrength = false,
  hint,
  labelAside,
}) {
  const [visible, setVisible] = useState(false);
  const strength = getPasswordStrength(value);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[12.5px] font-medium text-ink">
          {label}
        </label>
        {labelAside}
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`h-11 w-full rounded-md border bg-card pl-3 pr-11 text-[13.5px] text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/20 ${
            error ? 'border-gold' : 'border-line focus:border-gold'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {showStrength && value && (
        <div className="mt-2 flex items-center gap-3" aria-live="polite">
          <div className="flex flex-1 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={`h-1 flex-1 rounded-full ${
                  step <= strength.score ? (strength.score >= 3 ? 'bg-olive' : 'bg-gold') : 'bg-line'
                }`}
              />
            ))}
          </div>
          <span className="w-16 text-right text-[11.5px] text-muted">{strength.label}</span>
        </div>
      )}

      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[11.5px] text-muted">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}