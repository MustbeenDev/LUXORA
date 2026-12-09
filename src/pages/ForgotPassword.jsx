import { useState } from 'react';
import { ArrowLeft, CircleAlert, LoaderCircle, MailCheck } from 'lucide-react';
import { Link } from 'react-router';
import AuthLayout from '../componentscopy/auth/AuthLayout';
import { TextField } from '../componentscopy/checkout/FormFields';
import { BRAND } from '../data/siteConfig';
import { useAuth } from '../hooks/useAuth';
import { isValidEmail } from '../utils/validation';

/** Route: /forgot-password */
export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return undefined;
    if (!email.trim()) return setError('Please enter your email address.');
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    setError('');
    setFormError('');
    setSubmitting(true);
    try {
      const result = await requestPasswordReset(email);
      setSentTo(result.email);
    } catch (problem) {
      if (problem.fields?.email) setError(problem.fields.email);
      else setFormError(problem.message);
    }
    setSubmitting(false);
    return undefined;
  };

  return (
    <AuthLayout
      eyebrow="Account help"
      title="Reset your password"
      subtitle="Enter the email you used to sign up and we’ll send you a reset link."
    >
      <title>{`Reset password | ${BRAND.name}`}</title>

      {sentTo ? (
        <div className="rounded-md border border-olive/30 bg-olive/10 p-5" role="status">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            <MailCheck className="h-5 w-5 text-olive" />
            Check your inbox
          </p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            If an account exists for <span className="font-semibold text-ink">{sentTo}</span>, you’ll receive an email
            with a link to reset your password. The link works for 1 hour.
          </p>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            Nothing after a few minutes? Check your spam folder, or try again.
          </p>
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="mt-4 text-[13px] font-medium text-ink underline underline-offset-4 hover:text-olive"
          >
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && (
            <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
              <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
              {formError}
            </p>
          )}
          <TextField
            idPrefix="forgot"
            name="email"
            label="Email address"
            type="email"
            autoComplete="email"
            value={email}
            error={error}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError('');
            }}
            placeholder="you@example.com"
          />
          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
          >
            {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {submitting ? 'Sending…' : 'Send Reset Link'}
          </button>
        </form>
      )}

      <Link
        to="/login"
        className="mt-8 flex w-fit items-center gap-2 text-[13px] font-medium text-ink hover:text-olive"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to log in
      </Link>
    </AuthLayout>
  );
}