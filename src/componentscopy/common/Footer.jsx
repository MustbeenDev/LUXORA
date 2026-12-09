// import { useState } from 'react';
// import { ArrowRight, CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
// import { Link, useNavigate } from 'react-router';
// import {
//   BRAND,
//   FOOTER_COLUMNS,
//   FOOTER_PROMO,
//   LEGAL_LINKS,
//   SOCIAL_LINKS,
// } from '../../data/siteConfig';
// import { subscribe } from '../../services/emailService';
// import Container from './Container';
// import ImageWithFallback from './ImageWithFallback';
// import Logo from './Logo';
// import SocialIcon from './SocialIcons';

// // "#top" → Home page, "#products" → Shop page.
// // Other "#…" links (e.g. "#footer") just scroll on the current page.
// const resolveHref = (href) => {
//   if (href === '#top') return '/';
//   if (href === '#products') return '/shop';
//   return href;
// };

// /** Page links ("/about") use the router; "#…" and external links stay normal links. */
// function FooterLink({ href, className, children }) {
//   const to = resolveHref(href);
//   if (to.startsWith('/')) {
//     return (
//       <Link to={to} className={className}>
//         {children}
//       </Link>
//     );
//   }
//   return (
//     <a href={href} className={className}>
//       {children}
//     </a>
//   );
// }

// const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// const CURRENT_YEAR = new Date().getFullYear();

// /** Saved on the server (Admin → Subscribers); new subscribers get a welcome email. */
// function NewsletterForm() {
//   const [email, setEmail] = useState('');
//   const [status, setStatus] = useState({ type: 'idle', message: '' }); // idle · sending · success · error

//   const handleSubmit = async (event) => {
//     event.preventDefault();
//     if (status.type === 'sending') return;
//     const value = email.trim();

//     if (!value) {
//       setStatus({ type: 'error', message: 'Please enter your email address.' });
//       return;
//     }
//     if (!EMAIL_PATTERN.test(value)) {
//       setStatus({ type: 'error', message: 'Please enter a valid email address.' });
//       return;
//     }

//     setStatus({ type: 'sending', message: '' });
//     try {
//       await subscribe(value, 'footer');
//       setStatus({ type: 'success', message: 'Thank you! You are now subscribed.' });
//       setEmail('');
//     } catch (error) {
//       setStatus({ type: 'error', message: error.fields?.email ?? error.message });
//     }
//   };

//   const hasError = status.type === 'error';
//   const sending = status.type === 'sending';

//   return (
//     <form onSubmit={handleSubmit} noValidate className="mt-[14px]">
//       <div className="flex max-w-[360px] gap-1.5 lg:max-w-[310px]">
//         <label htmlFor="newsletter-email" className="sr-only">
//           Email address
//         </label>
//         <input
//           id="newsletter-email"
//           type="email"
//           value={email}
//           onChange={(event) => {
//             setEmail(event.target.value);
//             if (status.type === 'error' || status.type === 'success') setStatus({ type: 'idle', message: '' });
//           }}
//           placeholder="Your email address"
//           autoComplete="email"
//           aria-invalid={hasError}
//           aria-describedby="newsletter-status"
//           className={`h-10 min-w-0 flex-1 rounded-md border bg-transparent px-3 text-[13px] text-white lg:h-7 lg:px-2.5 lg:text-[11px] placeholder:text-white/55 focus:outline-none focus:ring-2 focus:ring-gold/30 ${
//             hasError ? 'border-gold' : 'border-white/30 focus:border-gold'
//           }`}
//         />
//         <button
//           type="submit"
//           disabled={sending}
//           className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-gold px-4 text-[13px] font-semibold text-white lg:h-7 lg:px-[15px] lg:text-[11px] hover:bg-sand hover:text-ink disabled:cursor-wait disabled:opacity-80"
//         >
//           {sending && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
//           Subscribe
//         </button>
//       </div>

//       <p
//         id="newsletter-status"
//         role="status"
//         aria-live="polite"
//         className={`mt-1 flex min-h-4 items-center gap-1.5 text-[10.5px] ${
//           hasError ? 'text-gold' : 'text-sand'
//         }`}
//       >
//         {status.type === 'error' && <CircleAlert className="h-3.5 w-3.5" />}
//         {status.type === 'success' && <CircleCheck className="h-3.5 w-3.5" />}
//         {status.message}
//       </p>
//     </form>
//   );
// }

// function PromoCard() {
//   const navigate = useNavigate();

//   return (
//     <div className="flex items-center gap-[21px]">
//       <ImageWithFallback
//         src={FOOTER_PROMO.image} // 👈 /public/images/promo.jpg
//         alt="Featured armchair"
//         tone="dark"
//         className="aspect-[141/104] w-[141px] shrink-0 rounded-md ring-1 ring-white/10"
//       />
//       <div>
//         <p className="whitespace-nowrap font-serif text-[16.5px] leading-tight text-white">{FOOTER_PROMO.title}</p>
//         <p className="mt-[3px] whitespace-nowrap text-[12.5px] text-white/90">{FOOTER_PROMO.subtitle}</p>
//         <button
//           type="button"
//           onClick={() => navigate('/shop', { state: { scrollTo: 'products' } })}
//           className="mt-[13px] inline-flex h-6 items-center gap-1.5 rounded-full bg-sand px-3 text-[10px] font-semibold text-ink hover:bg-gold hover:text-white"
//         >
//           {FOOTER_PROMO.cta}
//           <ArrowRight className="h-3 w-3" strokeWidth={2.2} />
//         </button>
//       </div>
//     </div>
//   );
// }

// export default function Footer() {
//   return (
//     <footer id="footer" className="flex min-h-[340px] flex-col scroll-mt-16 bg-ink text-white">
//       <Container className="flex-1 grid grid-cols-2 gap-x-6 gap-y-8 pb-7 pt-9 sm:gap-x-8 lg:grid-cols-[1.25fr_0.7fr_0.9fr_1.5fr] lg:pb-[7px] lg:pt-3 xl:grid-cols-[311fr_174fr_260fr_384fr_267fr] xl:gap-x-0">
//         {/* Brand */}
//         <div className="col-span-2 sm:col-span-1">
//           <Logo variant="dark" size="sm" />
//           <p className="mt-[13px] max-w-[260px] text-[13px] leading-[1.45] text-white/90 lg:max-w-[190px] lg:text-[11.5px] lg:leading-[15px]">
//             {BRAND.description}
//           </p>
//           <ul className="mt-2 flex items-center gap-[15px]">
//             {SOCIAL_LINKS.map((social) => (
//               <li key={social.icon}>
//                 <a
//                   href={social.href}
//                   target="_blank"
//                   rel="noreferrer"
//                   aria-label={social.label}
//                   className="block text-white hover:text-gold"
//                 >
//                   <SocialIcon name={social.icon} className="h-[14px] w-[14px]" />
//                 </a>
//               </li>
//             ))}
//           </ul>
//         </div>

//         {/* Quick Links + Customer Care */}
//         {FOOTER_COLUMNS.map((column) => (
//           <nav key={column.title} aria-label={column.title}>
//             <h3 className="text-[14px] font-semibold leading-5 text-white lg:text-[11.5px] lg:leading-4">
//               {column.title}
//             </h3>
//             <ul className="mt-2.5 lg:mt-[7px]">
//               {column.links.map((link) => (
//                 <li key={link.label} className="text-[13px] leading-7 lg:text-[9.5px] lg:leading-[15.2px]">
//                   <FooterLink href={link.href} className="text-white/85 hover:text-gold">
//                     {link.label}
//                   </FooterLink>
//                 </li>
//               ))}
//             </ul>
//           </nav>
//         ))}

//         {/* Newsletter */}
//         <div className="col-span-2 sm:col-span-1">
//           <h3 className="text-[14px] font-semibold leading-5 text-white lg:text-[11.5px] lg:leading-4">
//             Newsletter
//           </h3>
//           <p className="mt-2 text-[12px] leading-4 text-gold lg:mt-[10px] lg:text-[9.5px] lg:leading-3">
//             Subscribe to our newsletter for exclusive updates.
//           </p>
//           <NewsletterForm />
//         </div>

//         {/* Promo */}
//         <div className="col-span-2 xl:col-span-1">
//           <PromoCard />
//         </div>
//       </Container>

//       <div className="mt-auto border-t border-white/20">
//         <Container className="flex flex-col items-center gap-2 py-4 text-[11px] text-white/85 sm:flex-row sm:justify-between lg:h-[34px] lg:py-0 lg:text-[9px]">
//           <p>
//             © {CURRENT_YEAR} {BRAND.copyrightName}. All rights reserved.
//           </p>
//           <ul className="flex flex-wrap items-center justify-center">
//             {LEGAL_LINKS.map((link, index) => (
//               <li key={link.label} className="flex items-center">
//                 {index > 0 && <span className="mx-2 text-white/50" aria-hidden="true">|</span>}
//                 <FooterLink href={link.href} className="hover:text-gold">
//                   {link.label}
//                 </FooterLink>
//               </li>
//             ))}
//           </ul>
//         </Container>
//       </div>
//     </footer>
//   );
// }
import { useState } from 'react';
import { ArrowRight, CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import {
  BRAND,
  FOOTER_COLUMNS,
  FOOTER_PROMO,
  LEGAL_LINKS,
  SOCIAL_LINKS,
} from '../../data/siteConfig';
import { subscribe } from '../../services/emailService';
import Container from './Container';
import ImageWithFallback from './ImageWithFallback';
import Logo from './Logo';
import SocialIcon from './SocialIcons';

// "#top" → Home page, "#products" → Shop page.
// Other "#…" links (e.g. "#footer") just scroll on the current page.
const resolveHref = (href) => {
  if (href === '#top') return '/';
  if (href === '#products') return '/shop';
  return href;
};

/** Page links ("/about") use the router; "#…" and external links stay normal links. */
function FooterLink({ href, className, children }) {
  const to = resolveHref(href);
  if (to.startsWith('/')) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CURRENT_YEAR = new Date().getFullYear();

// Shared text styles, so every column lines up the same way.
const HEADING = 'text-[18px] font-semibold leading-5 text-white lg:text-[16.5px]';
const LINK = 'text-white/80 transition-colors hover:text-gold';

/** Saved on the server (Admin → Subscribers); new subscribers get a welcome email. */
function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: 'idle', message: '' }); // idle · sending · success · error

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status.type === 'sending') return;
    const value = email.trim();

    if (!value) {
      setStatus({ type: 'error', message: 'Please enter your email address.' });
      return;
    }
    if (!EMAIL_PATTERN.test(value)) {
      setStatus({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    setStatus({ type: 'sending', message: '' });
    try {
      await subscribe(value, 'footer');
      setStatus({ type: 'success', message: 'Thank you! You are now subscribed.' });
      setEmail('');
    } catch (error) {
      setStatus({ type: 'error', message: error.fields?.email ?? error.message });
    }
  };

  const hasError = status.type === 'error';
  const sending = status.type === 'sending';

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4">
      <div className="flex max-w-[400px] gap-2 lg:max-w-none">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status.type === 'error' || status.type === 'success') setStatus({ type: 'idle', message: '' });
          }}
          placeholder="Your email address"
          autoComplete="email"
          aria-invalid={hasError}
          aria-describedby="newsletter-status"
          className={`h-11 min-w-0 flex-1 rounded-md border bg-transparent px-3.5 text-[17px] text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-gold/30 lg:h-9 lg:px-3 lg:text-[15.5px] ${
            hasError ? 'border-gold' : 'border-white/30 focus:border-gold'
          }`}
        />
        <button
          type="submit"
          disabled={sending}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-md bg-gold px-5 text-[17px] font-semibold text-white hover:bg-sand hover:text-ink disabled:cursor-wait disabled:opacity-80 lg:h-9 lg:px-4 lg:text-[15.5px]"
        >
          {sending && <LoaderCircle className="h-4 w-4 animate-spin" />}
          Subscribe
        </button>
      </div>

      <p
        id="newsletter-status"
        role="status"
        aria-live="polite"
        className={`mt-2 flex min-h-[18px] items-center gap-1.5 text-[15.5px] leading-[18px] lg:text-[14.5px] ${
          hasError ? 'text-gold' : 'text-sand'
        }`}
      >
        {status.type === 'error' && <CircleAlert className="h-3.5 w-3.5 shrink-0" />}
        {status.type === 'success' && <CircleCheck className="h-3.5 w-3.5 shrink-0" />}
        {status.message}
      </p>
    </form>
  );
}

function PromoCard() {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-5">
      <ImageWithFallback
        src={FOOTER_PROMO.image} // 👈 /public/images/promo.jpg
        alt="Featured armchair"
        tone="dark"
        className="aspect-[141/104] w-[141px] shrink-0 rounded-md ring-1 ring-white/10 lg:w-[124px] xl:w-[141px]"
      />
      <div>
        <p className="whitespace-nowrap font-serif text-[23px] leading-tight text-white lg:text-[21px]">{FOOTER_PROMO.title}</p>
        <p className="mt-1 whitespace-nowrap text-[17px] text-white/85 lg:text-[16.5px]">{FOOTER_PROMO.subtitle}</p>
        <button
          type="button"
          onClick={() => navigate('/shop', { state: { scrollTo: 'products' } })}
          className="mt-3.5 inline-flex h-8 items-center gap-1.5 rounded-full bg-sand px-4 text-[15.5px] font-semibold text-ink hover:bg-gold hover:text-white lg:h-7 lg:px-3.5 lg:text-[14.5px]"
        >
          {FOOTER_PROMO.cta}
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}

/**
 * Desktop (1280px+): one row — brand · Quick Links · Customer Care · Newsletter · promo.
 * Laptop (1024–1279px): four columns; the promo sits under the newsletter.
 * Tablet / phone: two columns that stack.
 */
export default function Footer() {
  return (
    <footer id="footer" className="flex min-h-[340px] flex-col scroll-mt-16 bg-ink text-white">
      <Container className="grid flex-1 grid-cols-2 content-center gap-x-6 gap-y-9 py-10 sm:gap-x-10 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.6fr] lg:gap-x-10 lg:gap-y-6 lg:py-9 xl:grid-cols-[1.5fr_0.7fr_0.85fr_1.45fr_auto] xl:gap-x-10 xl:py-10">
        {/* Brand */}
        <div className="col-span-2 sm:col-span-1 lg:row-span-2 xl:row-span-1">
          <Logo variant="dark" size="sm" />
          <p className="mt-4 max-w-[300px] text-[17px] leading-[1.6] text-white/80 lg:max-w-[250px] lg:text-[16px]">
            {BRAND.description}
          </p>
          <ul className="mt-5 flex items-center gap-4">
            {SOCIAL_LINKS.map((social) => (
              <li key={social.icon}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="block text-white/90 transition-colors hover:text-gold"
                >
                  <SocialIcon name={social.icon} className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Quick Links + Customer Care */}
        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title} className="lg:row-span-2 xl:row-span-1">
            <h3 className={HEADING}>{column.title}</h3>
            <ul className="mt-4 space-y-2.5 lg:space-y-2">
              {column.links.map((link) => (
                <li key={link.label} className="text-[17px] leading-5 lg:text-[14.5px] lg:leading-[18px]">
                  <FooterLink href={link.href} className={LINK}>
                    {link.label}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        {/* Newsletter */}
        <div className="col-span-2 sm:col-span-1">
          <h3 className={HEADING}>Newsletter</h3>
          <p className="mt-3 text-[16px] leading-[1.5] text-gold lg:text-[14.5px]">
            Subscribe to our newsletter for exclusive updates.
          </p>
          <NewsletterForm />
        </div>

        {/* Promo */}
        <div className="col-span-2 self-start sm:col-span-1 lg:col-span-1">
          <PromoCard />
        </div>
      </Container>

      {/* Bottom bar — extra space (right on desktop, below on phones) so the "back to top" button never covers the links */}
      <div className="mt-auto border-t border-white/15">
        <Container className="flex flex-col items-center gap-2 pb-16 pt-5 text-[15px] text-white/75 sm:flex-row sm:py-4 sm:justify-between sm:pr-14 lg:h-[46px] lg:py-0 lg:pr-14 lg:text-[14px]">
          <p>
            © {CURRENT_YEAR} {BRAND.copyrightName}. All rights reserved.
          </p>
          <ul className="flex flex-wrap items-center justify-center">
            {LEGAL_LINKS.map((link, index) => (
              <li key={link.label} className="flex items-center">
                {index > 0 && (
                  <span className="mx-2.5 text-white/35" aria-hidden="true">
                    |
                  </span>
                )}
                <FooterLink href={link.href} className="transition-colors hover:text-gold">
                  {link.label}
                </FooterLink>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </footer>
  );
}