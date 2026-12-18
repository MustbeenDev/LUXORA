import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowRight, Mail, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import Logo from '../../componentscopy/common/Logo';

export default function SupplierForgotPassword() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);

    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        'Unable to process your request. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-page flex items-center justify-center px-4 py-12 font-sans text-ink">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
      <div className="rounded-lg border border-line bg-card p-6 shadow-[0_24px_60px_-40px_rgba(36,35,31,0.35)] sm:p-9">

        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-gold">
          Supplier portal
        </p>

        {sent ? (
          <>
            <div className="w-14 h-14 rounded-full bg-green-50 text-green-600 flex items-center justify-center mt-6 mb-5">
              <CheckCircle2 size={28} />
            </div>

            <h1 className="font-serif text-3xl text-ink">
              Check your email
            </h1>

            <p className="text-sm text-muted mt-3 leading-6">
              If a supplier account exists with this email, a password reset
              link has been sent. Please check your inbox.
            </p>

            <button
              onClick={() => {
                setSent(false);
                setEmail('');
              }}
              className="w-full mt-8 rounded-lg bg-ink hover:bg-olive text-white py-3.5 font-semibold text-sm"
            >
              Try another email
            </button>
          </>
        ) : (
          <>
            <h1 className="font-serif text-4xl text-ink mt-3 mb-2">
              Forgot password?
            </h1>

            <p className="text-sm text-muted mb-8 leading-6">
              Enter the email address associated with your supplier account.
              We'll send you a link to reset your password.
            </p>

            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Supplier email address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-md border border-line pl-11 pr-4 py-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/10"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 text-red-700 p-3 text-sm">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-ink hover:bg-olive text-white py-3.5 font-semibold text-sm transition disabled:opacity-60"
              >
                {loading ? 'Sending...' : 'Send reset link'}
                <ArrowRight size={17} />
              </button>
            </form>
          </>
        )}

        <Link
          to="/supplier/login"
          className="flex items-center justify-center gap-2 text-sm font-medium text-muted hover:text-gold mt-8"
        >
          <ArrowLeft size={16} />
          Back to supplier login
        </Link>
      </div>
      </div>
    </div>
  );
}