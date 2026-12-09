import { Link } from 'react-router';
import { BRAND } from '../../data/siteConfig';

/** House mark: roof + walls in the current text colour, arched door in gold. */
function HouseMark({ className = '' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 22.5 24 5l20 17.5" strokeWidth="3.4" />
      <path d="M9.5 18.5V42h29V18.5" strokeWidth="3.4" />
      <path d="M18 42V30.5a6 6 0 0 1 12 0V42" strokeWidth="3" className="text-gold" stroke="currentColor" />
    </svg>
  );
}

const SIZES = {
  md: {
    mark: 'h-9 w-9 sm:h-[44px] sm:w-[44px]',
    name: 'text-[23px] sm:text-[27px]',
    tagline: 'mt-1 text-[7.5px] sm:text-[8px]',
  },
  sm: {
    mark: 'h-[43.2px] w-[43.2px]',
    name: 'text-[26.4px]',
    tagline: 'mt-[3.6px] text-[8.4px]',
  },
};

/**
 * @param {'light' | 'dark'} variant — 'dark' is used on the charcoal footer.
 * @param {'md' | 'sm'} size        — 'sm' is the compact footer logo.
 */
export default function Logo({ variant = 'light', size = 'md', className = '' }) {
  const isDark = variant === 'dark';
  const sizes = SIZES[size] ?? SIZES.md;

  return (
    <Link
      to="/"
      className={`group inline-flex shrink-0 items-center gap-2.5 ${className}`}
      aria-label={`${BRAND.name} — home`}
    >
      <HouseMark className={`${sizes.mark} ${isDark ? 'text-gold' : 'text-ink'}`} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif tracking-[0.02em] ${sizes.name} ${isDark ? 'text-white' : 'text-ink'}`}
        >
          {BRAND.name}
        </span>
        <span
          className={`font-medium uppercase tracking-[0.17em] ${sizes.tagline} ${
            isDark ? 'text-sand' : 'text-ink'
          }`}
        >
          {BRAND.tagline}
        </span>
      </span>
    </Link>
  );
}