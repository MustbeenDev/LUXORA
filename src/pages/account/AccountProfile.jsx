import { useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import PasswordField from '../../componentscopy/auth/PasswordField';
import { TextField } from '../../componentscopy/checkout/FormFields';
import { BRAND } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';
import { PASSWORD_RULE, isValidEmail, isValidPhone, validatePassword } from '../../utils/validation';

function StatusMessage({ status }) {
  if (!status) return null;
  const success = status.type === 'success';
  const Icon = success ? CircleCheck : CircleAlert;
  return (
    <p
      role={success ? 'status' : 'alert'}
      className={`flex items-center gap-2 rounded-md border px-4 py-3 text-[13px] ${
        success ? 'border-olive/30 bg-olive/10 text-olive' : 'border-gold/40 bg-gold/10 text-ink'
      }`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${success ? 'text-olive' : 'text-gold'}`} />
      {status.message}
    </p>
  );
}

function SaveButton({ saving, children }) {
  return (
    <button
      type="submit"
      disabled={saving}
      className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
    >
      {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

function PersonalInfoForm() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone ?? '',
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const bind = (field) => ({
    idPrefix: 'profile',
    name: field,
    value: form[field],
    error: errors[field],
    onChange: (event) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      setStatus(null);
    },
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.firstName.trim()) nextErrors.firstName = 'Please enter your first name.';
    if (!form.lastName.trim()) nextErrors.lastName = 'Please enter your last name.';
    if (!isValidEmail(form.email)) nextErrors.email = 'Please enter a valid email address.';
    if (!isValidPhone(form.phone)) nextErrors.phone = 'Please enter a valid phone number.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await updateProfile(form);
      setStatus({ type: 'success', message: 'Your details have been updated.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    }
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-md border border-line bg-card p-5 sm:p-6">
      <h2 className="font-serif text-[22px] text-ink">Personal information</h2>
      <StatusMessage status={status} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField {...bind('firstName')} label="First name" autoComplete="given-name" />
        <TextField {...bind('lastName')} label="Last name" autoComplete="family-name" />
        <TextField {...bind('email')} label="Email address" type="email" autoComplete="email" />
        <TextField {...bind('phone')} label="Phone number" optional type="tel" autoComplete="tel" />
      </div>
      <SaveButton saving={saving}>Save changes</SaveButton>
    </form>
  );
}

function ChangePasswordForm() {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (field) => (value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setStatus(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.current) nextErrors.current = 'Please enter your current password.';
    const passwordError = validatePassword(form.next);
    if (passwordError) nextErrors.next = passwordError;
    else if (form.next === form.current) nextErrors.next = 'Choose a password different from your current one.';
    if (form.confirm !== form.next) nextErrors.confirm = 'Passwords do not match.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await changePassword(form.current, form.next);
      setForm({ current: '', next: '', confirm: '' });
      setStatus({ type: 'success', message: 'Your password has been changed.' });
    } catch (error) {
      setErrors({ current: error.message });
    }
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-md border border-line bg-card p-5 sm:p-6">
      <h2 className="font-serif text-[22px] text-ink">Change password</h2>
      <StatusMessage status={status} />
      <div className="grid gap-4 sm:max-w-md">
        <PasswordField
          id="profile-current-password"
          label="Current password"
          value={form.current}
          onChange={update('current')}
          error={errors.current}
        />
        <PasswordField
          id="profile-new-password"
          label="New password"
          value={form.next}
          onChange={update('next')}
          error={errors.next}
          autoComplete="new-password"
          showStrength
          hint={PASSWORD_RULE}
        />
        <PasswordField
          id="profile-confirm-password"
          label="Confirm new password"
          value={form.confirm}
          onChange={update('confirm')}
          error={errors.confirm}
          autoComplete="new-password"
        />
      </div>
      <SaveButton saving={saving}>Update password</SaveButton>
    </form>
  );
}

/** Route: /account/profile */
export default function AccountProfile() {
  return (
    <section className="space-y-6">
      <title>{`Profile & Security | ${BRAND.name}`}</title>
      <h1 className="font-serif text-[30px] leading-none text-ink sm:text-[34px]">Profile &amp; Security</h1>
      <PersonalInfoForm />
      <ChangePasswordForm />
    </section>
  );
}