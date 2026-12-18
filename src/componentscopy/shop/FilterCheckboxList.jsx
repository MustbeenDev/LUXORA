import { Check } from 'lucide-react';

/**
 * Checkbox list with counts — used for Categories, Material and Availability.
 * Options may carry `depth` (sub-categories are indented).
 * `compact` matches the tighter Material list in the reference.
 */
export default function FilterCheckboxList({
  name,
  options,
  selected,
  counts = {},
  onToggle,
  compact = false,
}) {
  return (
    <ul className={compact ? 'space-y-[3px]' : 'space-y-[7px]'}>
      {options.map((option) => {
        const checked = selected.includes(option.value);
        const count = counts[option.value] ?? 0;

        return (
          <li key={option.value} style={option.depth ? { paddingLeft: `${option.depth * 12}px` } : undefined}>
            <label
              className={`group flex cursor-pointer items-center gap-2.5 ${
                compact ? 'leading-[14px]' : 'leading-[15.6px]'
              }`}
            >
              <input
                type="checkbox"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onToggle(option.value)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex shrink-0 items-center justify-center rounded-[3px] border transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-olive/40 ${
                  compact ? 'h-[13px] w-[13px]' : 'h-[15px] w-[15px]'
                } ${
                  checked
                    ? 'border-olive bg-olive text-white'
                    : 'border-muted/40 bg-card group-hover:border-olive'
                }`}
              >
                {checked && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
              </span>
              <span
                className={`flex-1 transition-colors group-hover:text-ink ${
                  checked ? 'font-medium text-ink' : 'text-muted'
                } ${compact ? 'text-[11.5px] leading-[14px]' : 'text-[12.5px] leading-[15.6px]'}`}
              >
                {option.label}
              </span>
              <span className={`text-muted ${compact ? 'text-[11.5px]' : 'text-[12px]'}`}>
                ({count})
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}