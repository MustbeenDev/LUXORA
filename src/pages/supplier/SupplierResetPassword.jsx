import { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import Logo from '../../componentscopy/common/Logo';
import { checkResetToken } from '../../services/authService';

export default function SupplierResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resetPassword } = useAuth();

  const token = searchParams.get('token');

  const [validating, setValidating] = useState(true);
  const [valid, setValid] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    if (!token) {
      setValid(false);
      setValidating(false);
      return;
    }

    checkResetToken(token)
      .then((result) => {
        if (!active) return;
        setEmail(typeof result === 'string' ? result : result?.email || '');
        setValid(true);
      })
      .catch(() => {
        if (active) setValid(false);
      })
      .finally(() => {
        if (active) setValidating(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        'Unable to reset password. Please try again.'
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

        {validating ? (
          <div className="py-12 text-center text-sm text-muted">
            Verifying your reset link...
          </div>
        ) : success ? (
          <>
            <div className="w-14 h-14 rounded-full bg-green-50 text-green-600 flex items-center justify-center mt-6 mb-5">
              <CheckCircle2 size={28} />
            </div>

            <h1 className="font-serif text-3xl text-ink">
              Password updated
            </h1>

            <p className="text-sm text-muted mt-3 leading-6">
              Your supplier account password has been changed successfully.
            </p>

            <button
              onClick={() => navigate('/supplier/login', { replace: true })}
              className="w-full mt-8 flex items-center justify-center gap-2 rounded-lg bg-ink hover:bg-olive text-white py-3.5 font-semibold text-sm"
            >
              Go to supplier login
              <ArrowRight size={17} />
            </button>
          </>
        ) : !valid ? (
          <>
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mt-6 mb-5">
              <AlertCircle size={28} />
            </div>

            <h1 className="font-serif text-3xl text-ink">
              Link expired
            </h1>

            <p className="text-sm text-muted mt-3 leading-6">
              This password reset link is invalid or has expired. Request a
              new link to continue.
            </p>

            <Link
              to="/supplier/forgot-password"
              className="w-full mt-8 flex items-center justify-center gap-2 rounded-lg bg-ink hover:bg-olive text-white py-3.5 font-semibold text-sm"
            >
              Request new link
              <ArrowRight size={17} />
            </Link>
          </>
        ) : (
          <>
            <h1 className="font-serif text-4xl text-ink mt-3 mb-2">
              Reset password
            </h1>

            <p className="text-sm text-muted mb-7">
              Create a new password for your supplier account.
            </p>

            {email && (
              <p className="text-xs text-muted mb-5">
                Account: <strong className="text-ink">{email}</strong>
              </p>
            )}

            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  New password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-md border border-line pl-11 pr-4 py-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Confirm new password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Enter password again"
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
                {loading ? 'Updating password...' : 'Update password'}
                <ArrowRight size={17} />
              </button>
            </form>
          </>
        )}

        {!success && (
          <Link
            to="/supplier/login"
            className="flex items-center justify-center gap-2 text-sm font-medium text-muted hover:text-gold mt-8"
          >
            <ArrowLeft size={16} />
            Back to supplier login
          </Link>
        )}
      </div>
      </div>
    </div>
  );
}