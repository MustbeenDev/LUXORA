import { formatPrice } from '../../utils/format';

const dayLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** Rounds up to a tidy axis maximum: 840 → 1,000, 2,300 → 2,500. */
function niceMax(value) {
  if (value <= 0) return 100;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * power >= value);
  return step * power;
}

const shortMoney = (value) => (value >= 1000 ? `$${(value / 1000).toFixed(value % 1000 ? 1 : 0)}k` : `$${value}`);

/** Bar chart of daily sales (no chart library needed). Hover or focus a bar to see the day’s numbers. */
export default function SalesChart({ data }) {
  const max = niceMax(Math.max(...data.map((day) => day.revenue)));
  const total = data.reduce((sum, day) => sum + day.revenue, 0);

  return (
    <figure>
      <figcaption className="sr-only">
        Sales for the last {data.length} days, {formatPrice(total)} in total.
      </figcaption>
      <div className="relative h-[220px] pl-12">
        {[1, 0.5, 0].map((fraction) => (
          <div
            key={fraction}
            className="absolute inset-x-0 border-t border-dashed border-line"
            style={{ bottom: `${fraction * 100}%` }}
            aria-hidden="true"
          >
            <span className="absolute -top-2.5 left-0 bg-card pr-2 text-[11px] text-muted">{shortMoney(max * fraction)}</span>
          </div>
        ))}

        <ol className="relative flex h-full items-end gap-1 sm:gap-2">
          {data.map((day, index) => {
            const height = (day.revenue / max) * 100;
            // Keep the tooltip inside the chart for the first and last few bars.
            let tipPosition = 'left-1/2 -translate-x-1/2';
            if (index < 2) tipPosition = 'left-0';
            if (index > data.length - 3) tipPosition = 'right-0';
            const label = `${dayLabel.format(day.date)}: ${formatPrice(day.revenue)}, ${day.orders} order${day.orders === 1 ? '' : 's'}`;
            return (
              <li key={day.date.toISOString()} className="group relative flex h-full flex-1 items-end">
                <span
                  tabIndex={0}
                  aria-label={label}
                  className="block w-full rounded-t-[3px] bg-olive/75 outline-none transition-colors group-hover:bg-olive focus-visible:bg-olive focus-visible:ring-2 focus-visible:ring-gold"
                  style={{ height: `${height}%`, minHeight: day.revenue > 0 ? 3 : 0 }}
                />
                <span
                  className={`pointer-events-none absolute z-10 mb-2 whitespace-nowrap ${tipPosition} rounded-md bg-ink px-2.5 py-1.5 text-[11.5px] text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100`}
                  style={{ bottom: `${height}%` }}
                  aria-hidden="true"
                >
                  <span className="block font-semibold">{formatPrice(day.revenue)}</span>
                  <span className="block text-white/70">
                    {dayLabel.format(day.date)} · {day.orders} order{day.orders === 1 ? '' : 's'}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-2 flex gap-1 pl-12 sm:gap-2" aria-hidden="true">
        {data.map((day, index) => (
          <span key={day.date.toISOString()} className="flex-1 whitespace-nowrap text-center text-[10.5px] text-muted">
            {(data.length - 1 - index) % 3 === 0 ? dayLabel.format(day.date) : ''}
          </span>
        ))}
      </div>
    </figure>
  );
}