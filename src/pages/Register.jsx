import { useState } from 'react';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import AuthLayout from '../componentscopy/auth/AuthLayout';
import PasswordField from '../componentscopy/auth/PasswordField';
import { FieldError, TextField } from '../componentscopy/checkout/FormFields';
import { BRAND } from '../data/siteConfig';
import { useAuth } from '../hooks/useAuth';
import { PASSWORD_RULE, isValidEmail, isValidPhone, validatePassword } from '../utils/validation';

const INITIAL = { firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '', terms: false };

function validate(form) {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = 'Please enter your first name.';
  if (!form.lastName.trim()) errors.lastName = 'Please enter your last name.';
  if (!form.email.trim()) errors.email = 'Please enter your email address.';
  else if (!isValidEmail(form.email)) errors.email = 'Please enter a valid email address.';
  if (!isValidPhone(form.phone)) errors.phone = 'Please enter a valid phone number.';
  const passwordError = validatePassword(form.password);
  if (passwordError) errors.password = passwordError;
  if (!form.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match.';
  if (!form.terms) errors.terms = 'Please accept the terms to continue.';
  return errors;
}

/** Route: /register */
export default function Register() {
  const { register, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ?? '/account';

  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isLoggedIn && !submitting) return <Navigate to={redirectTo} replace />;

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const bind = (field) => ({
    idPrefix: 'register',
    name: field,
    value: form[field],
    error: errors[field],
    onChange: (event) => update(field, event.target.value),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setFormError('');
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      document.getElementById(`register-${firstInvalid}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(error.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout eyebrow="Join us" title="Create your account" subtitle="It only takes a minute.">
      <title>{`Create account | ${BRAND.name}`}</title>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            {formError}
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField {...bind('firstName')} label="First name" autoComplete="given-name" />
          <TextField {...bind('lastName')} label="Last name" autoComplete="family-name" />
        </div>
        <TextField {...bind('email')} label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
        <TextField {...bind('phone')} label="Phone number" optional type="tel" autoComplete="tel" placeholder="+92 300 1234567" />
        <PasswordField
          id="register-password"
          label="Password"
          value={form.password}
          onChange={(value) => update('password', value)}
          error={errors.password}
          autoComplete="new-password"
          showStrength
          hint={PASSWORD_RULE}
        />
        <PasswordField
          id="register-confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={(value) => update('confirmPassword', value)}
          error={errors.confirmPassword}
          autoComplete="new-password"
        />

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-ink">
            <input
              id="register-terms"
              type="checkbox"
              checked={form.terms}
              onChange={(event) => update('terms', event.target.checked)}
              aria-invalid={Boolean(errors.terms)}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent-olive)]"
            />
            <span>
              I agree to the{' '}
              <a
                href="/policies/terms"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                Terms &amp; Conditions
              </a>{' '}
              and{' '}
              <a
                href="/policies/privacy"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                Privacy Policy
              </a>
              .
            </span>
          </label>
          <FieldError id="register-terms-error" message={errors.terms} />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
        >
          {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {submitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-center text-[13.5px] text-muted">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="font-semibold text-ink underline underline-offset-4 hover:text-olive">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}