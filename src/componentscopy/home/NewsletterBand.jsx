import { useEffect, useState } from 'react';
import { Check, CircleAlert, Copy, LoaderCircle, Mail } from 'lucide-react';
import { useLocation } from 'react-router';
import { HOME_NEWSLETTER } from '../../data/homeContent';
import { subscribe } from '../../services/emailService';
import { isValidEmail } from '../../utils/validation';
import Container from '../common/Container';

/**
 * Large newsletter sign-up (Home and Blog pages) that reveals the welcome coupon code.
 * The email is saved on the server (Admin → Subscribers), which also sends a welcome email with the code.
 */
export default function NewsletterBand() {
  const { pathname } = useLocation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (sending) return undefined;
    if (!email.trim()) return setError('Please enter your email address.');
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    setError('');
    setSending(true);
    try {
      await subscribe(email, pathname.startsWith('/blog') ? 'blog' : 'home');
      setSubscribed(true);
    } catch (problem) {
      setError(problem.fields?.email ?? problem.message);
    }
    setSending(false);
    return undefined;
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(HOME_NEWSLETTER.couponCode);
      setCopied(true);
    } catch {
      /* clipboard blocked — the code is visible on screen */
    }
  };

  return (
    <section aria-labelledby="newsletter-title" className="py-16 lg:py-24">
      <Container>
        <div className="grid items-center gap-8 rounded-lg bg-ink px-6 py-10 text-white sm:px-10 sm:py-14 lg:grid-cols-[1fr_minmax(0,460px)] lg:px-16">
          <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
              <Mail className="h-5 w-5 text-gold" strokeWidth={1.7} />
            </span>
            <h2 id="newsletter-title" className="mt-5 font-serif text-[32px] leading-tight sm:text-[42px]">
              {HOME_NEWSLETTER.title}
            </h2>
            <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-white/75">{HOME_NEWSLETTER.text}</p>
          </div>

          {subscribed ? (
            <div className="rounded-md border border-white/15 bg-white/5 p-6" role="status">
              <p className="flex items-center gap-2 text-[15px] font-semibold">
                <Check className="h-5 w-5 text-gold" strokeWidth={2.4} />
                You’re on the list!
              </p>
              <p className="mt-2 text-[13.5px] text-white/75">Use this code at checkout for 15% off your first order:</p>
              <div className="mt-4 flex items-center gap-3">
                <span className="flex h-12 flex-1 items-center justify-center rounded-md border border-dashed border-gold font-mono text-[18px] font-semibold tracking-[0.2em] text-gold">
                  {HOME_NEWSLETTER.couponCode}
                </span>
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex h-12 items-center gap-2 rounded-md bg-gold px-5 text-[13.5px] font-semibold text-white hover:bg-sand hover:text-ink"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <label htmlFor="home-newsletter-email" className="sr-only">
                Email address
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="home-newsletter-email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Your email address"
                  autoComplete="email"
                  aria-invalid={Boolean(error)}
                  aria-describedby="home-newsletter-error"
                  className={`h-12 w-full min-w-0 rounded-md sm:flex-1 border bg-white/5 px-4 text-[14px] text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-gold/30 ${
                    error ? 'border-gold' : 'border-white/25 focus:border-gold'
                  }`}
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-gold px-7 text-[14px] font-semibold text-white hover:bg-sand hover:text-ink disabled:cursor-wait disabled:opacity-80"
                >
                  {sending && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {sending ? 'Subscribing…' : 'Subscribe'}
                </button>
              </div>
              <p id="home-newsletter-error" className="mt-2 flex min-h-5 items-center gap-1.5 text-[12.5px] text-gold" role="alert">
                {error && <CircleAlert className="h-3.5 w-3.5" />}
                {error}
              </p>
              <p className="text-[12px] text-white/50">No spam. Unsubscribe at any time.</p>
            </form>
          )}
        </div>
      </Container>
    </section>
  );
}