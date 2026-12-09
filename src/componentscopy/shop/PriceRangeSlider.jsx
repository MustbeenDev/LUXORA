import { PRICE_LIMITS } from '../../data/filterOptions';
import { formatWholePrice } from '../../utils/format';

// Two stacked native range inputs; only their thumbs receive pointer events.
const RANGE_INPUT_CLASSES = [
  'pointer-events-none absolute inset-x-0 top-1/2 h-4 w-full -translate-y-1/2 appearance-none bg-transparent',
  '[&::-webkit-slider-runnable-track]:h-4 [&::-webkit-slider-runnable-track]:bg-transparent',
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:mt-[2px] [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-200 hover:[&::-webkit-slider-thumb]:scale-125 active:[&::-webkit-slider-thumb]:cursor-grabbing',
  '[&::-moz-range-track]:bg-transparent',
  '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0',
  'focus-visible:outline-none focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-olive/30',
].join(' ');

export default function PriceRangeSlider({ value, onChange }) {
  const [minValue, maxValue] = value;
  const { min, max, step, minGap } = PRICE_LIMITS;

  const toPercent = (amount) => ((amount - min) / (max - min)) * 100;

  const handleMin = (event) => {
    const next = Math.min(Number(event.target.value), maxValue - minGap);
    onChange([next, maxValue]);
  };

  const handleMax = (event) => {
    const next = Math.max(Number(event.target.value), minValue + minGap);
    onChange([minValue, next]);
  };

  // When both thumbs meet at the right edge, keep the min thumb on top so it can move back.
  const minOnTop = minValue > max - (max - min) * 0.1;

  return (
    <div>
      <div className="relative mx-1.5 h-4">
        <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-line" />
        <div
          className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-ink"
          style={{ left: `${toPercent(minValue)}%`, right: `${100 - toPercent(maxValue)}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={minValue}
          onChange={handleMin}
          aria-label="Minimum price"
          aria-valuetext={formatWholePrice(minValue)}
          className={`${RANGE_INPUT_CLASSES} [&::-moz-range-thumb]:bg-muted [&::-webkit-slider-thumb]:bg-muted ${
            minOnTop ? 'z-20' : 'z-10'
          }`}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={maxValue}
          onChange={handleMax}
          aria-label="Maximum price"
          aria-valuetext={formatWholePrice(maxValue)}
          className={`${RANGE_INPUT_CLASSES} z-10 [&::-moz-range-thumb]:bg-ink [&::-webkit-slider-thumb]:bg-ink`}
        />
      </div>

      <div
        className="mt-[3px] flex items-center justify-between text-[11px] font-semibold leading-4 text-ink"
        aria-live="polite"
      >
        <span>{formatWholePrice(minValue)}</span>
        <span>
          {formatWholePrice(maxValue)}
          {maxValue >= max && '+'}
        </span>
      </div>
    </div>
  );
}