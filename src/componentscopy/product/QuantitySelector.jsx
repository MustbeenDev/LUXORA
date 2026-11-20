import { Minus, Plus } from 'lucide-react';

export default function QuantitySelector({ value, onChange, min = 1, max = 10, disabled = false }) {
  const set = (next) => onChange(Math.max(min, Math.min(max, next)));

  return (
    <div
      className={`flex h-12 shrink-0 items-center rounded-md border border-line bg-card ${
        disabled ? 'opacity-50' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        className="flex h-full w-10 items-center justify-center text-ink hover:text-olive disabled:cursor-not-allowed disabled:text-muted/50"
      >
        <Minus className="h-4 w-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(event) => set(Number(event.target.value) || min)}
        aria-label="Quantity"
        className="h-full w-10 appearance-none bg-transparent text-center text-[14px] font-semibold text-ink focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
      />
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        className="flex h-full w-10 items-center justify-center text-ink hover:text-olive disabled:cursor-not-allowed disabled:text-muted/50"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}