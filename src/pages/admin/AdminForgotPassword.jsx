
import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Mail, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export default function AdminForgotPassword() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Please enter your admin email address.');
      return;
    }

    try {
      setLoading(true);
      await requestPasswordReset(email.trim());
      setMessage(
        'If an admin account exists with this email, a password reset link has been sent.'
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        'Unable to send reset link. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-page flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/10">
            <ShieldCheck className="h-7 w-7 text-gold" />
          </div>

          <h1 className="text-2xl font-semibold text-ink">
            Admin Password Recovery
          </h1>

          <p className="mt-2 text-sm text-ink/60">
            Enter your admin email to receive a password reset link.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-sm">
          {message ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />

              <h2 className="mt-4 text-lg font-semibold text-ink">
                Check Your Email
              </h2>

              <p className="mt-2 text-sm leading-6 text-ink/60">
                {message}
              </p>

              <Link
                to="/admin/login"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-medium text-white hover:opacity-90"
              >
                <ArrowLeft size={16} />
                Back to Admin Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-ink">
                  Admin Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full rounded-lg border border-line bg-page py-3 pl-10 pr-4 text-sm text-ink outline-none focus:border-gold"
                    required
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>

              <Link
                to="/admin/login"
                className="flex items-center justify-center gap-2 text-sm text-ink/60 hover:text-gold"
              >
                <ArrowLeft size={16} />
                Back to Admin Login
              </Link>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
