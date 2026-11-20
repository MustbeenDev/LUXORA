import { Star } from 'lucide-react';

export function StarDisplay({ value = 0, size = 14, className = '' }) {
  const rounded = Math.round(value);
  return (
    <span className={`inline-flex gap-0.5 text-gold ${className}`} aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          width={size}
          height={size}
          strokeWidth={1.5}
          className={star <= rounded ? 'fill-gold' : 'fill-transparent'}
        />
      ))}
    </span>
  );
}

export function StarInput({ value = 0, onChange, invalid = false }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-invalid={invalid}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          onClick={() => onChange(star)}
          className="text-gold"
        >
          <Star width={22} height={22} strokeWidth={1.5} className={star <= value ? 'fill-gold' : 'fill-transparent'} />
        </button>
      ))}
    </div>
  );
}
