
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import PasswordField from '../../componentscopy/auth/PasswordField';
import { checkResetToken } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';

export default function AdminResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const { resetPassword } = useAuth();

  const [validating, setValidating] = useState(true);
  const [validToken, setValidToken] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    const validateToken = async () => {
      if (!token) {
        setValidToken(false);
        setValidating(false);
        return;
      }

      try {
        await checkResetToken(token);
        if (active) setValidToken(true);
      } catch {
        if (active) setValidToken(false);
      } finally {
        if (active) setValidating(false);
      }
    };

    validateToken();

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        'Unable to reset password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-page flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/10">
            <ShieldCheck className="h-7 w-7 text-gold" />
          </div>

          <h1 className="text-2xl font-semibold text-ink">
            Reset Admin Password
          </h1>

          <p className="mt-2 text-sm text-ink/60">
            Create a new password for your admin account.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-8">
          {validating ? (
            <p className="py-6 text-center text-sm text-ink/60">
              Verifying reset link...
            </p>
          ) : success ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />

              <h2 className="mt-4 text-lg font-semibold text-ink">
                Password Updated
              </h2>

              <p className="mt-2 text-sm text-ink/60">
                Your admin password has been changed successfully.
              </p>

              <Link
                to="/admin/login"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-medium text-white hover:opacity-90"
              >
                Go to Admin Login
              </Link>
            </div>
          ) : !validToken ? (
            <div className="text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-red-500" />

              <h2 className="mt-4 text-lg font-semibold text-ink">
                Invalid or Expired Link
              </h2>

              <p className="mt-2 text-sm text-ink/60">
                This password reset link is invalid or has expired.
                Please request a new one.
              </p>

              <Link
                to="/admin/forgot-password"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-medium text-white hover:opacity-90"
              >
                Request New Link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <PasswordField
                label="New Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
              />

              <PasswordField
                label="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
              />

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
                {loading ? 'Updating...' : 'Update Password'}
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
