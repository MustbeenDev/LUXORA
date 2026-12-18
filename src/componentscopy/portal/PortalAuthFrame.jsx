import { ArrowLeft, CircleAlert } from 'lucide-react';
import { Link } from 'react-router';
import Logo from '../common/Logo';
import { BRAND } from '../../data/siteConfig';

/*
 * Sign-in / sign-up frame for the Seller and Supplier portals.
 * Same look as the admin login page (pages/admin/AdminLogin.jsx).
 */

/** Admin-style text input classes (with room for an icon via extra classes). */
export const authInputClass =
  'h-11 w-full rounded-md border border-line bg-card px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

/** Admin-style primary button (the site theme shows it in orange). */
export const authButtonClass =
  'flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive';

export function AuthLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-ink">
      {children}
    </label>
  );
}

export function AuthError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
      <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
      {children}
    </p>
  );
}

/**
 * @param {string} eyebrow   small orange label, e.g. "Seller portal"
 * @param {string} title     serif heading
 * @param {string} [description]
 * @param {string} [pageTitle]  browser tab title
 * @param {string} [maxWidth]   Tailwind max-width class for the card column
 */
export default function PortalAuthFrame({ eyebrow, title, description, pageTitle, maxWidth = 'max-w-[440px]', children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-12 font-sans text-ink">
      {pageTitle && <title>{`${pageTitle} | ${BRAND.name}`}</title>}
      <meta name="robots" content="noindex" />

      <div className={`w-full ${maxWidth}`}>
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-lg border border-line bg-card p-6 shadow-[0_24px_60px_-40px_rgba(36,35,31,0.35)] sm:p-9">
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-gold">{eyebrow}</p>
          <h1 className="mt-2 font-serif text-[30px] leading-tight text-ink">{title}</h1>
          {description && <p className="mt-2 text-[14px] text-muted">{description}</p>}

          <div className="mt-7">{children}</div>
        </div>

        {footer}

        <p className="mt-6 text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" />
            Back to store
          </Link>
        </p>
      </div>
    </div>
  );
}