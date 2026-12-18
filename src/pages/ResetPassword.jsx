
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  MailX,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import AuthLayout from '../componentscopy/auth/AuthLayout';
import PasswordField from '../componentscopy/auth/PasswordField';
import { BRAND } from '../data/siteConfig';
import { useAuth } from '../hooks/useAuth';
import { checkResetToken } from '../services/authService';
import { PASSWORD_RULE, validatePassword } from '../utils/validation';

const buttonClasses =
  'flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive';

function ExpiredLink() {
  return (
    <div className="rounded-md border border-gold/40 bg-gold/10 p-5" role="alert">
      <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <MailX className="h-5 w-5 text-gold" />
        This link doesn’t work any more
      </p>

      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        Reset links work for 1 hour and can only be used once. Ask for a new
        one and use the latest email we send.
      </p>

      <Link to="/forgot-password" className={`${buttonClasses} mt-4`}>
        Send me a new link
      </Link>
    </div>
  );
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const { resetPassword, user } = useAuth();

  const [check, setCheck] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;

    checkResetToken(token)
      .then((email) => {
        if (active) setCheck({ token, email });
      })
      .catch((error) => {
        if (active) {
          setCheck({
            token,
            expired: error.status === 400,
            error: error.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [token, attempt]);

  const result = check?.token === token ? check : null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const nextErrors = {};
    const problem = validatePassword(password);

    if (problem) nextErrors.password = problem;

    if (!confirm) {
      nextErrors.confirm = 'Please confirm your new password.';
    } else if (confirm !== password) {
      nextErrors.confirm = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    setFormError('');

    if (Object.keys(nextErrors).length) {
      document
        .getElementById(
          nextErrors.password ? 'reset-password' : 'reset-confirm',
        )
        ?.focus();

      return;
    }

    setSaving(true);

    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (error) {
      if (error.fields?.token) {
        setCheck({ token, expired: true, error: error.message });
      } else if (error.fields?.password) {
        setErrors({ password: error.fields.password });
      } else {
        setFormError(error.message);
      }

      setSaving(false);
    }
  };

  const dashboardPath =
    user?.role === 'seller'
      ? '/seller'
      : user?.role === 'admin'
      ? '/admin'
      : user?.role === 'supplier'
        ? '/supplier'
        : '/account';

  const dashboardLabel =
    user?.role === 'seller'
      ? 'Go to seller portal'
      : user?.role === 'admin'
      ? 'Go to the admin panel'
      : user?.role === 'supplier'
        ? 'Go to supplier dashboard'
        : 'Go to my account';

  let content;

  if (done) {
    content = (
      <div
        className="rounded-md border border-olive/30 bg-olive/10 p-5"
        role="status"
      >
        <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <CircleCheck className="h-5 w-5 text-olive" />
          Password changed
        </p>

        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          You’re now logged in with your new password. For your security,
          you’ve been logged out on your other devices.
        </p>

        <Link to={dashboardPath} className={`${buttonClasses} mt-4`}>
          {dashboardLabel}
        </Link>
      </div>
    );
  } else if (!token || result?.expired) {
    content = <ExpiredLink />;
  } else if (!result) {
    content = (
      <div
        className="flex justify-center py-10"
        role="status"
        aria-label="Checking your link"
      >
        <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  } else if (result.error) {
    content = (
      <div
        className="rounded-md border border-gold/40 bg-gold/10 p-5"
        role="alert"
      >
        <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <CircleAlert className="h-5 w-5 text-gold" />
          We couldn’t check your link
        </p>

        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          {result.error}
        </p>

        <button
          type="button"
          onClick={() => {
            setCheck(null);
            setAttempt((count) => count + 1);
          }}
          className={`${buttonClasses} mt-4`}
        >
          Try again
        </button>
      </div>
    );
  } else {
    content = (
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <p className="text-[13.5px] text-muted">
          Choose a new password for{' '}
          <span className="font-semibold text-ink">{result.email}</span>.
        </p>

        {formError && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink"
          >
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            {formError}
          </p>
        )}

        <PasswordField
          id="reset-password"
          label="New password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            if (errors.password) {
              setErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          error={errors.password}
          autoComplete="new-password"
          showStrength
          hint={PASSWORD_RULE}
        />

        <PasswordField
          id="reset-confirm"
          label="Confirm new password"
          value={confirm}
          onChange={(value) => {
            setConfirm(value);
            if (errors.confirm) {
              setErrors((prev) => ({ ...prev, confirm: undefined }));
            }
          }}
          error={errors.confirm}
          autoComplete="new-password"
        />

        <button
          type="submit"
          disabled={saving}
          className={buttonClasses}
        >
          {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {saving ? 'Saving…' : 'Save New Password'}
        </button>
      </form>
    );
  }

  return (
    <AuthLayout
      eyebrow="Account help"
      title="Choose a new password"
      subtitle="Use at least 8 characters, including a letter and a number."
    >
      <title>{`New password | ${BRAND.name}`}</title>

      <meta name="referrer" content="no-referrer" />

      {content}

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
