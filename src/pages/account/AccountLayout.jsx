import { Heart, LayoutDashboard, LogOut, MapPin, Package, UserCog } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import Container from '../../componentscopy/common/Container';
import { useAuth } from '../../hooks/useAuth';
import { useShop } from '../../hooks/useShop';

const getInitials = (user) => `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

const memberSince = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

/** Route: /account/* — sidebar + the selected section. Guests are redirected by <RequireAuth>. */
export default function AccountLayout() {
  const { user, logout } = useAuth();
  const { wishlistCount } = useShop();
  const navigate = useNavigate();

  const links = [
    { to: '/account', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/account/orders', label: 'Orders', icon: Package },
    { to: '/account/addresses', label: 'Addresses', icon: MapPin },
    { to: '/account/wishlist', label: 'Wishlist', icon: Heart, count: wishlistCount },
    { to: '/account/profile', label: 'Profile & Security', icon: UserCog },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <Container className="pb-16 pt-6 lg:pb-20 lg:pt-10">
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
        <aside className="min-w-0 rounded-md border border-line bg-card p-4 lg:self-start lg:p-5">
          <div className="flex items-center gap-3 border-b border-line pb-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-[18px] text-white">
              {getInitials(user)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-ink">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-[12px] text-muted">{user.email}</p>
              <p className="text-[11px] text-muted">Member since {memberSince.format(new Date(user.createdAt))}</p>
            </div>
          </div>

          <nav aria-label="My account" className="pt-3">
            <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col">
              {links.map(({ to, label, icon: Icon, end, count }) => (
                <li key={to} className="shrink-0">
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-[13.5px] ${
                        isActive ? 'bg-ink font-semibold text-white' : 'text-ink hover:bg-page'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    {label}
                    {count > 0 && (
                      <span className="ml-auto rounded-full bg-olive px-1.5 text-[10.5px] font-semibold text-white">
                        {count}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
              <li className="shrink-0 lg:mt-2 lg:border-t lg:border-line lg:pt-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-[13.5px] text-muted hover:bg-page hover:text-ink"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.8} />
                  Log out
                </button>
              </li>
            </ul>
          </nav>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </Container>
  );
}