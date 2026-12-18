
import { useEffect, useState } from 'react';
import { CircleAlert, LoaderCircle, Menu } from 'lucide-react';
import { Outlet, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { useContent } from '../../hooks/useContent';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { useShop } from '../../hooks/useShop';
import { loadCustomers } from '../../services/authService';
import { getStartupData } from '../../services/startup';
import AdminSidebar from './AdminSidebar';

/** Frame for every /admin page: sidebar, top bar and page content (no store header/footer). */
export default function AdminLayout() {
  const { user } = useAuth();
  const { loadAdminData } = useShop();
  const { loadAdminContent } = useContent();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [storeLogo, setStoreLogo] = useState(() => getStartupData().settings?.logo || '');

  useLockBodyScroll(menuOpen);

  // Customer accounts, orders, coupons, articles and messages come from the server;
  // load them when the admin panel opens.
  useEffect(() => {
    let active = true;

    Promise.all([loadCustomers(), loadAdminData(), loadAdminContent()])
      .catch((error) => active && setLoadError(error.message))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [loadAdminData, loadAdminContent]);

  // Each admin page starts at the top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  // Keep the store logo updated independently from the admin profile picture.
  useEffect(() => {
    const handleLogoUpdate = (event) => {
      setStoreLogo(event.detail?.logo || '');
    };

    window.addEventListener('luxora-store-logo-updated', handleLogoUpdate);

    return () => {
      window.removeEventListener('luxora-store-logo-updated', handleLogoUpdate);
    };
  }, []);

  const initials =
    `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || 'A';

  return (
   <div className="luxora-admin-shell min-h-screen bg-page font-sans text-ink lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <meta name="robots" content="noindex" />

      <AdminSidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        storeLogo={storeLogo}
      />

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-card px-4 sm:px-6 lg:px-8 print:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open admin menu"
            aria-expanded={menuOpen}
            aria-controls="admin-menu"
            className="-ml-1.5 flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-page lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <p className="text-[13px] font-medium text-muted">Admin panel</p>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-right leading-tight sm:block">
              <span className="block text-[13.5px] font-semibold text-ink">
                {user?.firstName} {user?.lastName}
              </span>
              <span className="block text-[12px] text-muted">
                {user?.email}
              </span>
            </span>

            {/* Admin profile picture — separate from the store logo */}
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt="Admin profile"
                className="h-11 w-11 rounded-full border border-line object-cover"
              />
            ) : (
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-[13px] font-semibold text-ink"
                aria-label="Admin profile"
              >
                {initials}
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {loadError && (
            <p
              role="alert"
              className="mb-5 flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink"
            >
              <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
              Couldn’t load the store data: {loadError}
            </p>
          )}

          {loading ? (
            <div className="flex justify-center py-24" role="status" aria-label="Loading">
              <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
