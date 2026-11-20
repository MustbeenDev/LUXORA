import { useState } from 'react';
import { ArrowRight, CircleAlert, CircleCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import {
  BRAND,
  FOOTER_COLUMNS,
  FOOTER_PROMO,
  LEGAL_LINKS,
  SOCIAL_LINKS,
} from '../../data/siteConfig';
import Container from './Container';
import ImageWithFallback from './ImageWithFallback';
import Logo from './Logo';
import SocialIcon from './SocialIcons';

// "#top" / "#products" belong to the shop page, so they become app routes.
// Other "#…" links (e.g. "#footer") just scroll on the current page.
const resolveHref = (href) => {
  if (href === '#top') return '/';
  if (href === '#products') return '/#products';
  return href;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CURRENT_YEAR = new Date().getFullYear();

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: 'idle', message: '' });

  const handleSubmit = (event) => {
    event.preventDefault();
    const value = email.trim();

    if (!value) {
      setStatus({ type: 'error', message: 'Please enter your email address.' });
      return;
    }
    if (!EMAIL_PATTERN.test(value)) {
      setStatus({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    // Connect your newsletter provider here (Mailchimp, Klaviyo, your API …).
    setStatus({ type: 'success', message: 'Thank you! You are now subscribed.' });
    setEmail('');
  };

  const hasError = status.type === 'error';

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-[14px]">
      <div className="flex max-w-[360px] gap-1.5 lg:max-w-[310px]">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status.type !== 'idle') setStatus({ type: 'idle', message: '' });
          }}
          placeholder="Your email address"
          autoComplete="email"
          aria-invalid={hasError}
          aria-describedby="newsletter-status"
          className={`h-10 min-w-0 flex-1 rounded-md border bg-transparent px-3 text-[13px] text-white lg:h-7 lg:px-2.5 lg:text-[11px] placeholder:text-white/55 focus:outline-none focus:ring-2 focus:ring-gold/30 ${
            hasError ? 'border-gold' : 'border-white/30 focus:border-gold'
          }`}
        />
        <button
          type="submit"
          className="h-10 shrink-0 rounded-md bg-gold px-4 text-[13px] font-semibold text-white lg:h-7 lg:px-[15px] lg:text-[11px] hover:bg-sand hover:text-ink"
        >
          Subscribe
        </button>
      </div>

      <p
        id="newsletter-status"
        role="status"
        aria-live="polite"
        className={`mt-1 flex min-h-4 items-center gap-1.5 text-[10.5px] ${
          hasError ? 'text-gold' : 'text-sand'
        }`}
      >
        {status.type === 'error' && <CircleAlert className="h-3.5 w-3.5" />}
        {status.type === 'success' && <CircleCheck className="h-3.5 w-3.5" />}
        {status.message}
      </p>
    </form>
  );
}

function PromoCard() {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-[21px]">
      <ImageWithFallback
        src={FOOTER_PROMO.image} // 👈 /public/images/promo.jpg
        alt="Featured armchair"
        tone="dark"
        className="aspect-[141/104] w-[141px] shrink-0 rounded-md ring-1 ring-white/10"
      />
      <div>
        <p className="whitespace-nowrap font-serif text-[16.5px] leading-tight text-white">{FOOTER_PROMO.title}</p>
        <p className="mt-[3px] whitespace-nowrap text-[12.5px] text-white/90">{FOOTER_PROMO.subtitle}</p>
        <button
          type="button"
          onClick={() => navigate('/', { state: { scrollTo: 'products' } })}
          className="mt-[13px] inline-flex h-6 items-center gap-1.5 rounded-full bg-sand px-3 text-[10px] font-semibold text-ink hover:bg-gold hover:text-white"
        >
          {FOOTER_PROMO.cta}
          <ArrowRight className="h-3 w-3" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}

export default function Footer() {
  return (
    <footer id="footer" className="scroll-mt-16 bg-ink text-white">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-8 pb-7 pt-9 sm:gap-x-8 lg:grid-cols-[1.25fr_0.7fr_0.9fr_1.5fr] lg:pb-[7px] lg:pt-3 xl:grid-cols-[311fr_174fr_260fr_384fr_267fr] xl:gap-x-0">
        {/* Brand */}
        <div className="col-span-2 sm:col-span-1">
          <Logo variant="dark" size="sm" />
          <p className="mt-[13px] max-w-[260px] text-[13px] leading-[1.45] text-white/90 lg:max-w-[190px] lg:text-[11.5px] lg:leading-[15px]">
            {BRAND.description}
          </p>
          <ul className="mt-2 flex items-center gap-[15px]">
            {SOCIAL_LINKS.map((social) => (
              <li key={social.icon}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="block text-white hover:text-gold"
                >
                  <SocialIcon name={social.icon} className="h-[14px] w-[14px]" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Quick Links + Customer Care */}
        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h3 className="text-[14px] font-semibold leading-5 text-white lg:text-[11.5px] lg:leading-4">
              {column.title}
            </h3>
            <ul className="mt-2.5 lg:mt-[7px]">
              {column.links.map((link) => (
                <li key={link.label} className="text-[13px] leading-7 lg:text-[9.5px] lg:leading-[15.2px]">
                  {resolveHref(link.href).startsWith('/') ? (
                    <Link to={resolveHref(link.href)} className="text-white/85 hover:text-gold">
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} className="text-white/85 hover:text-gold">
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}

        {/* Newsletter */}
        <div className="col-span-2 sm:col-span-1">
          <h3 className="text-[14px] font-semibold leading-5 text-white lg:text-[11.5px] lg:leading-4">
            Newsletter
          </h3>
          <p className="mt-2 text-[12px] leading-4 text-gold lg:mt-[10px] lg:text-[9.5px] lg:leading-3">
            Subscribe to our newsletter for exclusive updates.
          </p>
          <NewsletterForm />
        </div>

        {/* Promo */}
        <div className="col-span-2 xl:col-span-1">
          <PromoCard />
        </div>
      </Container>

      <div className="border-t border-white/20">
        <Container className="flex flex-col items-center gap-2 py-4 text-[11px] text-white/85 sm:flex-row sm:justify-between lg:h-[34px] lg:py-0 lg:text-[9px]">
          <p>
            © {CURRENT_YEAR} {BRAND.copyrightName}. All rights reserved.
          </p>
          <ul className="flex flex-wrap items-center justify-center">
            {LEGAL_LINKS.map((link, index) => (
              <li key={link.label} className="flex items-center">
                {index > 0 && <span className="mx-2 text-white/50" aria-hidden="true">|</span>}
                <a href={link.href} className="hover:text-gold">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </footer>
  );
}