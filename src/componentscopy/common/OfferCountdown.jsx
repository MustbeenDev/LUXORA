import { useEffect, useState } from 'react';
import { getOfferStatus } from '../../utils/offers';

const UNIT = { DAY: 'DAYS', HOUR: 'HOURS', MINUTE: 'MINUTES', SECOND: 'SECONDS' };

export default function OfferCountdown({ offer, compact = false, endAt, startAt }) {
  const target = endAt ?? offer?.endAt;
  const upcomingTarget = startAt ?? offer?.startAt;
  const [, setTick] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setTick((tick) => tick + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const status = getOfferStatus(offer, now);
  if (status === 'expired') return <p className="text-[12px] font-medium text-muted">This offer has expired.</p>;

  const targetTime = status === 'upcoming' ? new Date(upcomingTarget).getTime() : new Date(target).getTime();
  let remaining = Math.max(0, targetTime - now.getTime());

  if (status === 'upcoming') {
    return <p className="rounded-md border border-gold/30 bg-gold/10 px-3 py-2 text-[12px] font-medium text-ink">Starts at {new Date(upcomingTarget).toLocaleString()}</p>;
  }
  if (!target || remaining <= 0) return <p className="text-[12px] font-medium text-muted">This offer has expired.</p>;

  const days = Math.floor(remaining / 86400000); remaining %= 86400000;
  const hours = Math.floor(remaining / 3600000); remaining %= 3600000;
  const minutes = Math.floor(remaining / 60000); remaining %= 60000;
  const seconds = Math.floor(remaining / 1000);
  const units = [[days, UNIT.DAY], [hours, UNIT.HOUR], [minutes, UNIT.MINUTE], [seconds, UNIT.SECOND]];

  return (
    <div className={`grid grid-cols-4 overflow-hidden rounded-md bg-[#24231F] text-white ${compact ? 'gap-px' : 'gap-1 p-2 sm:p-3'}`} role="timer" aria-label="Offer countdown">
      {units.map(([value, label]) => (
        <div key={label} className="min-w-0 text-center">
          <span className="block text-[15px] font-bold tabular-nums sm:text-[20px]">{String(value).padStart(2, '0')}</span>
          <span className="block text-[8px] font-semibold tracking-[0.08em] text-[#B99562] sm:text-[9px]">{label}</span>
        </div>
      ))}
    </div>
  );
}
