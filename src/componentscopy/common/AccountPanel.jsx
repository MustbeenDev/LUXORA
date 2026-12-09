import { Heart, LayoutDashboard, LogOut, MapPin, Package, UserCog } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { BRAND } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';

const LINKS = [
  { to: '/account', label: 'My Account', icon: LayoutDashboard },
  { to: '/account/orders', label: 'My Orders', icon: Package },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/profile', label: 'Profile & Security', icon: UserCog },
];

/** Navbar account dropdown: links when logged in, Log in / Create account for guests. */
export default function AccountPanel({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    onClose();
    navigate('/');
  };

  return (
    <div
      role="dialog"
      aria-label="Account"
      className="absolute right-0 top-full z-50 mt-3 w-[min(272px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-card text-left shadow-[0_24px_48px_-20px_rgba(36,35,31,0.3)]"
    >
      {user ? (
        <>
          <div className="flex items-center gap-3 border-b border-line px-4 py-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-[15px] text-white">
              {`${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-ink">Hi, {user.firstName}</p>
              <p className="truncate text-[12px] text-muted">{user.email}</p>
            </div>
          </div>
          <ul className="p-1.5">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] text-ink hover:bg-page hover:text-olive"
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                  {label}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-line pt-1">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-[13px] text-muted hover:bg-page hover:text-ink"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.8} />
                Log out
              </button>
            </li>
          </ul>
        </>
      ) : (
        <div className="p-5">
          <p className="font-serif text-[20px] text-ink">Welcome to {BRAND.name}</p>
          <p className="mt-1 text-[12.5px] text-muted">Log in to track orders and save your favourites.</p>
          <Link
            to="/login"
            onClick={onClose}
            className="mt-4 flex h-10 items-center justify-center rounded-md bg-ink text-[13px] font-semibold text-white hover:bg-olive"
          >
            Log In
          </Link>
          <Link
            to="/register"
            onClick={onClose}
            className="mt-2 flex h-10 items-center justify-center rounded-md border border-ink text-[13px] font-semibold text-ink hover:bg-ink hover:text-white"
          >
            Create Account
          </Link>
        </div>
      )}
    </div>
  );
}