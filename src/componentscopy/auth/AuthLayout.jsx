import { Heart, Package, Zap } from 'lucide-react';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';

const PERKS = [
  { icon: Package, text: 'Track your orders in one place' },
  { icon: Heart, text: 'Save favourites to your wishlist' },
  { icon: Zap, text: 'Check out faster with saved addresses' },
];

/**
 * Two-column card for Login / Register / Forgot password.
 * 👉 Side image: /public/images/auth.jpg (portrait, ~900 × 1100).
 */
export default function AuthLayout({ eyebrow, title, subtitle, children }) {
  return (
    <Container className="py-10 lg:py-16">
      <div className="mx-auto grid max-w-[1040px] overflow-hidden rounded-lg border border-line bg-card shadow-[0_24px_60px_-40px_rgba(36,35,31,0.35)] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
        <div className="px-6 py-10 sm:px-12 sm:py-12">
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-gold">{eyebrow}</p>
          <h1 className="mt-2 font-serif text-[34px] leading-tight text-ink sm:text-[38px]">{title}</h1>
          {subtitle && <p className="mt-2 text-[14px] text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>

        <div className="relative hidden min-h-[560px] lg:block">
          <ImageWithFallback src="/images/auth.jpg" alt="" tone="dark" fill placeholderClassName="items-end justify-start p-6" />
          <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/60 to-ink/10" aria-hidden="true" />
          <div className="absolute inset-x-0 bottom-0 p-10 text-white">
            <p className="font-serif text-[30px] leading-tight">Design a home you love coming back to.</p>
            <ul className="mt-6 space-y-3">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-[13.5px] text-white/90">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
                    <Icon className="h-4 w-4 text-gold" strokeWidth={1.8} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Container>
  );
}