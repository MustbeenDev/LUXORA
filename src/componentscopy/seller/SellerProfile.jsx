import { useEffect, useState } from 'react';
import { LoaderCircle, Save, UserRound, Mail, CircleAlert, CheckCircle2 } from 'lucide-react';
import { AdminPageHeader } from '../admin/AdminUI';
import { useAuth } from '../../hooks/useAuth';

export default function SellerProfile() {
  const { user, updateProfile } = useAuth();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setForm({
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
    });
  }, [user]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();

    if (!firstName || !lastName) {
      setError('First name and last name are required.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await updateProfile({ firstName, lastName });
      setSuccess('Your profile has been updated successfully.');
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        'Unable to update your profile.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader title="My Account" description="Manage your Store Owner account information." />

      <div className="rounded-lg border border-line bg-card p-6 sm:p-8">
        <div className="mb-7 flex items-center gap-4 border-b border-line pb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-sand/50 text-olive">
            <UserRound size={27} />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-ink">
              {user?.firstName || 'Store Owner'} {user?.lastName || ''}
            </h3>
            <p className="truncate text-sm text-muted">
              {user?.email || ''}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <CircleAlert size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">
                First Name
              </span>
              <input
                name="firstName"
                type="text"
                required
                maxLength={60}
                value={form.firstName}
                onChange={handleChange}
                placeholder="Enter first name"
                className="w-full rounded-md border border-line px-4 py-3 text-sm text-ink outline-none transition focus:border-gold"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">
                Last Name
              </span>
              <input
                name="lastName"
                type="text"
                required
                maxLength={60}
                value={form.lastName}
                onChange={handleChange}
                placeholder="Enter last name"
                className="w-full rounded-md border border-line px-4 py-3 text-sm text-ink outline-none transition focus:border-gold"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink">
              Email Address
            </span>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="email"
                value={user?.email ?? ''}
                readOnly
                className="w-full cursor-not-allowed rounded-lg border border-line bg-sand/50 py-3 pl-11 pr-4 text-sm text-muted outline-none"
              />
            </div>
            <span className="mt-1 block text-xs text-muted">
              Your account email cannot be changed here.
            </span>
          </label>

          <div className="flex justify-end border-t border-line pt-5">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-md bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-olive disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}