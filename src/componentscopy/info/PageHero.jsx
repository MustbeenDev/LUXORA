import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import Container from '../common/Container';

/**
 * Title band with breadcrumb, used by About, Contact, FAQ, policy pages and Track Order.
 * `label`:  short name for this page in the breadcrumb (defaults to the title).
 * `crumbs`: pages between Home and this page, e.g. [{ label: 'Policies', to: '/policies/privacy' }].
 */
export default function PageHero({ eyebrow, title, label, text, crumbs = [], children, align = 'left' }) {
  const centered = align === 'center';
  const trail = [...crumbs, { label: label ?? title, current: true }];

  return (
    <section className="border-b border-line bg-sand/50">
      <Container>
        <nav aria-label="Breadcrumb" className="py-4 lg:py-5">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
            <li>
              <Link to="/" className="hover:text-ink">
                Home
              </Link>
            </li>
            {trail.map((crumb) => (
              <li key={crumb.label} className="flex items-center gap-2">
                <ChevronRight className="h-3 w-3 text-muted/60" aria-hidden="true" />
                {crumb.current && (
                  <span aria-current="page" className="font-medium text-ink">
                    {crumb.label}
                  </span>
                )}
                {!crumb.current && crumb.to && (
                  <Link to={crumb.to} className="hover:text-ink">
                    {crumb.label}
                  </Link>
                )}
                {!crumb.current && !crumb.to && <span>{crumb.label}</span>}
              </li>
            ))}
          </ol>
        </nav>

        <div className={`pb-12 pt-3 lg:pb-16 lg:pt-5 ${centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}>
          {eyebrow && (
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold">{eyebrow}</p>
          )}
          <h1 className="mt-2 font-serif text-[38px] leading-[1.08] text-ink sm:text-[50px]">{title}</h1>
          {text && <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-[16px]">{text}</p>}
          {children}
        </div>
      </Container>
    </section>
  );
}