import { Check } from 'lucide-react';

const LIGHT_SWATCHES = new Set(['cream', 'beige']);

export default function ColorSwatches({ options, selected, counts = {}, onToggle }) {
  return (
    <ul className="flex items-center justify-between gap-2 px-0.5 pt-px">
      {options.map((color) => {
        const isSelected = selected.includes(color.value);
        return (
          <li key={color.value}>
            <button
              type="button"
              onClick={() => onToggle(color.value)}
              aria-pressed={isSelected}
              aria-label={`${color.label} (${counts[color.value] ?? 0})`}
              title={color.label}
              style={{ backgroundColor: color.hex }}
              className={`flex h-6 w-6 items-center justify-center rounded-full ring-offset-2 ring-offset-page hover:scale-110 ${
                isSelected ? 'ring-2 ring-ink' : 'ring-1 ring-ink/5'
              }`}
            >
              {isSelected && (
                <Check
                  className={`h-3 w-3 ${LIGHT_SWATCHES.has(color.value) ? 'text-ink' : 'text-white'}`}
                  strokeWidth={3}
                />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
