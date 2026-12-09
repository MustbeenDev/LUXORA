import { useState } from 'react';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import AuthLayout from '../componentscopy/auth/AuthLayout';
import PasswordField from '../componentscopy/auth/PasswordField';
import { TextField } from '../componentscopy/checkout/FormFields';
import { BRAND } from '../data/siteConfig';
import { useAuth } from '../hooks/useAuth';
import { isValidEmail } from '../utils/validation';

/** Route: /login */
export default function Login() {
  const { login, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ?? '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isLoggedIn && !submitting) return <Navigate to={redirectTo} replace />;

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
      await login({ email, password, remember });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(error.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout eyebrow="Welcome back" title="Log in to your account" subtitle="Track orders, manage addresses and see your wishlist.">
      <title>{`Log in | ${BRAND.name}`}</title>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            {formError}
          </p>
        )}

        <TextField
          idPrefix="login"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
        />
        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          labelAside={
            <Link to="/forgot-password" className="text-[12px] text-muted underline underline-offset-4 hover:text-ink">
              Forgot password?
            </Link>
          }
        />

        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 cursor-pointer accent-[var(--accent-olive)]"
          />
          Keep me logged in
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
        >
          {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {submitting ? 'Logging in…' : 'Log In'}
        </button>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-center text-[13.5px] text-muted">
        New to {BRAND.name}?{' '}
        <Link to="/register" state={location.state} className="font-semibold text-ink underline underline-offset-4 hover:text-olive">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}