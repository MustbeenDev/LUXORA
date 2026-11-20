import { Check } from 'lucide-react';

const LIGHT_FINISHES = new Set(['cream', 'beige']);

/** Swatch picker for the product finish (colour / upholstery). */
export default function FinishSelector({ options, value, onChange }) {
  const selected = options.find((option) => option.value === value);

  return (
    <fieldset>
      <legend className="text-[13px] text-muted">
        Finish: <span className="font-semibold text-ink">{selected?.label}</span>
      </legend>
      <div className="mt-2.5 flex flex-wrap gap-3">
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <label key={option.value} className="cursor-pointer" title={option.label}>
              <input
                type="radio"
                name="finish"
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <span
                style={{ backgroundColor: option.hex }}
                className={`flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 ring-offset-page transition-transform duration-200 hover:scale-110 peer-focus-visible:ring-olive ${
                  isSelected ? 'ring-2 ring-ink' : 'ring-1 ring-ink/10'
                }`}
              >
                {isSelected && (
                  <Check
                    className={`h-3.5 w-3.5 ${LIGHT_FINISHES.has(option.value) ? 'text-ink' : 'text-white'}`}
                    strokeWidth={3}
                  />
                )}
              </span>
              <span className="sr-only">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}