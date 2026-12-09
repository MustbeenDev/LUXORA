import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth';

/**
 * Lets only admins into /admin. Guests go to the admin login; signed-in customers see a message.
 * ⚠️ This only hides the pages in the browser — your backend must also check the admin role.
 */
export default function RequireAdmin({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  if (isAdmin) return children;

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 font-sans text-ink">
      <title>No access | Admin</title>
      <div className="w-full max-w-md rounded-lg border border-line bg-card p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sand">
          <ShieldAlert className="h-6 w-6 text-ink" strokeWidth={1.6} />
        </span>
        <h1 className="mt-5 font-serif text-[28px] text-ink">No admin access</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          You’re signed in as <span className="font-semibold text-ink">{user.email}</span>. This account can’t open the
          admin panel.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={logout}
            className="h-11 rounded-md bg-ink px-6 text-[13.5px] font-semibold text-white hover:bg-olive"
          >
            Switch account
          </button>
          <Link
            to="/"
            className="flex h-11 items-center justify-center rounded-md border border-line px-6 text-[13.5px] font-medium text-ink hover:border-ink"
          >
            Back to store
          </Link>
        </div>
      </div>
    </div>
  );
}