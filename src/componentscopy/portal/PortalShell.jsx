import { useEffect, useState, useSyncExternalStore } from 'react';
import { LogOut, Menu, Store, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router';
import { BRAND } from '../../data/siteConfig';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { getStartupData } from '../../services/startup';

/*
 * Frame for the Store Owner (Seller) and Supplier portals.
 * It uses the same markup, colours and sizes as the admin panel
 * (componentscopy/admin/AdminLayout.jsx + AdminSidebar.jsx), so all three
 * workspaces look the same.
 */

const DESKTOP_QUERY = '(min-width: 64rem)';

const subscribe = (callback) => {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
};

const getIsDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

/**
 * @param {object}   props
 * @param {string}   props.id          menu id, e.g. "seller-menu"
 * @param {string}   props.tag         small label next to the brand, e.g. "Seller"
 * @param {string}   props.panelLabel  text in the top bar, e.g. "Store Owner panel"
 * @param {string}   props.homeTo      dashboard link
 * @param {Array}    props.navGroups   [{ label, items: [{ to, label, icon, end, badge }] }]
 * @param {object}   props.user        { name, email, picture }
 * @param {Function} props.onLogout
 */
export default function PortalShell({ id, tag, panelLabel, homeTo, navGroups, user, onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const isDesktop = useSyncExternalStore(subscribe, getIsDesktop);
  const storeLogo = getStartupData().settings?.logo || '';

  useLockBodyScroll(menuOpen);

  // Each page starts at the top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  const close = () => setMenuOpen(false);
  const name = user?.name || '';
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || tag?.[0]?.toUpperCase() || 'L';

  return (
    <div className="min-h-screen bg-page font-sans text-ink lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <meta name="robots" content="noindex" />

      <div
        className={`fixed inset-0 z-40 bg-ink/50 transition-opacity lg:hidden print:hidden ${
          menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={close}
        aria-hidden="true"
      />

      <aside
        id={id}
        aria-label={`${tag} menu`}
        inert={!isDesktop && !menuOpen}
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-ink text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 print:hidden ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-white/10 px-5">
          <Link
            to={homeTo}
            onClick={close}
            className="flex min-w-0 items-center gap-2.5"
            aria-label={`${BRAND.name} ${tag} — dashboard`}
          >
            {storeLogo ? (
              <span className="flex h-10 max-w-[150px] items-center overflow-hidden">
                <img src={storeLogo} alt="Store logo" className="h-full max-w-full object-contain" />
              </span>
            ) : (
              <span className="font-serif text-[22px] tracking-[0.02em]">{BRAND.name}</span>
            )}
            <span className="rounded bg-gold px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
              {tag}
            </span>
          </Link>

          <button
            type="button"
            onClick={close}
            aria-label={`Close ${tag.toLowerCase()} menu`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          className="flex-1 space-y-6 overflow-y-auto px-3 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label={`${tag} sections`}
        >
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">
                {group.label}
              </p>

              <ul className="space-y-1">
                {group.items.map(({ to, label, icon: Icon, end, badge }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      onClick={close}
                      className={({ isActive }) =>
                        `flex h-11 items-center gap-3 rounded-md px-3 text-[14px] font-medium transition-colors ${
                          isActive ? 'bg-white/12 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                      {label}
                      {badge > 0 && (
                        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-semibold text-white">
                          {badge}
                        </span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="space-y-1 border-t border-white/10 px-3 py-4">
          <Link
            to="/"
            className="flex h-11 items-center gap-3 rounded-md px-3 text-[14px] text-white/70 hover:bg-white/5 hover:text-white"
          >
            <Store className="h-[18px] w-[18px]" strokeWidth={1.8} />
            View store
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-[14px] text-white/70 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.8} />
            Log out
          </button>

          <p className="truncate px-3 pt-2 text-[12px] text-white/45">{user?.email}</p>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-card px-4 sm:px-6 lg:px-8 print:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={`Open ${tag.toLowerCase()} menu`}
            aria-expanded={menuOpen}
            aria-controls={id}
            className="-ml-1.5 flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-page lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <p className="text-[13px] font-medium text-muted">{panelLabel}</p>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-right leading-tight sm:block">
              <span className="block text-[13.5px] font-semibold text-ink">{name}</span>
              <span className="block text-[12px] text-muted">{user?.email}</span>
            </span>

            {user?.picture ? (
              <img src={user.picture} alt="" className="h-11 w-11 rounded-full border border-line object-cover" />
            ) : (
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-[13px] font-semibold text-ink"
                aria-hidden="true"
              >
                {initials}
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}