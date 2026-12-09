import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import AuthLayout from '../componentscopy/auth/AuthLayout';
import { BRAND } from '../data/siteConfig';
import { unsubscribe } from '../services/emailService';

/**
 * Route: /unsubscribe?token=…  (the "Unsubscribe" link at the bottom of newsletter emails)
 * Takes the email off the newsletter list as soon as the page opens.
 */
export default function Unsubscribe() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  // { token, email } or { token, error }
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    unsubscribe(token)
      .then((email) => active && setResult({ token, email }))
      .catch((error) => active && setResult({ token, error: error.message }));
    return () => {
      active = false;
    };
  }, [token, attempt]);

  const current = result?.token === token ? result : null;
  const error = token ? current?.error : 'This unsubscribe link is incomplete. Please use the link from the email again.';

  let content;
  if (error) {
    content = (
      <div className="rounded-md border border-gold/40 bg-gold/10 p-5" role="alert">
        <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <CircleAlert className="h-5 w-5 text-gold" />
          We couldn’t unsubscribe you
        </p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{error}</p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          You can also{' '}
          <Link to="/contact" className="font-medium text-ink underline underline-offset-4 hover:text-olive">
            contact us
          </Link>{' '}
          and we’ll do it for you.
        </p>
        {token && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setAttempt((count) => count + 1);
            }}
            className="mt-4 text-[13px] font-medium text-ink underline underline-offset-4 hover:text-olive"
          >
            Try again
          </button>
        )}
      </div>
    );
  } else if (!current) {
    content = (
      <div className="flex justify-center py-10" role="status" aria-label="Unsubscribing">
        <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  } else {
    content = (
      <div className="rounded-md border border-olive/30 bg-olive/10 p-5" role="status">
        <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <CircleCheck className="h-5 w-5 text-olive" />
          You’ve been unsubscribed
        </p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          <span className="font-semibold text-ink">{current.email}</span> won’t get our newsletter any more. You’ll still
          get emails about your orders and your account.
        </p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Changed your mind? Subscribe again at the bottom of any page.
        </p>
      </div>
    );
  }

  return (
    <AuthLayout eyebrow="Newsletter" title="Unsubscribe" subtitle={`Stop getting the ${BRAND.name} newsletter.`}>
      <title>{`Unsubscribe | ${BRAND.name}`}</title>
      <meta name="robots" content="noindex" />
      {content}
      <Link
        to="/"
        className="mt-8 inline-flex h-11 items-center rounded-md border border-ink px-6 text-[13.5px] font-semibold text-ink hover:bg-ink hover:text-white"
      >
        Back to the store
      </Link>
    </AuthLayout>
  );
}