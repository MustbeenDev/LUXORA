
import { useState } from 'react';
import { ArrowLeft, CircleAlert, LoaderCircle } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import PasswordField from '../../componentscopy/auth/PasswordField';
import { TextField } from '../../componentscopy/checkout/FormFields';
import Logo from '../../componentscopy/common/Logo';
import { BRAND } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';
import { isValidEmail } from '../../utils/validation';

/** Route: /admin/login */
export default function AdminLogin() {
  const { adminLogin, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const redirectTo = from?.startsWith('/admin') ? from : '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAdmin && !submitting) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Please enter your email address.';
    else if (!isValidEmail(email)) nextErrors.email = 'Please enter a valid email address.';
    if (!password) nextErrors.password = 'Please enter your password.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      await adminLogin({ email, password, remember });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(error.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-12 font-sans text-ink">
      <title>{`Admin login | ${BRAND.name}`}</title>
      <meta name="robots" content="noindex" />

      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-lg border border-line bg-card p-6 shadow-[0_24px_60px_-40px_rgba(36,35,31,0.35)] sm:p-9">
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-gold">Admin panel</p>
          <h1 className="mt-2 font-serif text-[30px] leading-tight text-ink">Sign in to manage your store</h1>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {formError && (
              <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
                <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
                {formError}
              </p>
            )}

            <TextField
              idPrefix="admin"
              name="email"
              label="Email address"
              type="email"
              autoComplete="username"
              value={email}
              error={errors.email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@yourstore.com"
            />
            <PasswordField
              id="admin-password"
              label="Password"
              value={password}
              onChange={setPassword}
              error={errors.password}
            />

            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[var(--accent-olive)]"
                />
                Keep me signed in
              </label>

              <Link
               to="/admin/forgot-password"
                className="text-[13px] font-medium text-olive underline underline-offset-4 hover:text-ink"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
            >
              {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" />
            Back to store
          </Link>
        </p>
      </div>
    </div>
  );
}
