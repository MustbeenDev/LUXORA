
import { useSyncExternalStore } from 'react';
import {
  Inbox,
  LayoutDashboard,
  LogOut,
  MailOpen,
  Newspaper,
  Package,
  Settings,
  ShoppingBag,
  Store,
  TicketPercent,
  Users,
  Truck,
  ClipboardList,
  Boxes,
  Wallet,
  Receipt,
  ArrowLeftRight,
  Landmark,
  TrendingUp,
  BookOpen,
  FileText,
  Scale,
  ListTree,
  RotateCcw,
  X,
  FolderTree,
  ClipboardCheck,
  Building2,
  SlidersHorizontal,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router';
import { BRAND } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';
import { useContent } from '../../hooks/useContent';
import { useShop } from '../../hooks/useShop';
import { countUnread } from '../../utils/messages';
import { needsAction } from '../../utils/orders';

/** Admin menu, grouped by management area. */
const NAV_GROUPS = [
  {
    label: 'Store',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, badge: 'orders' },
      { to: '/admin/returns', label: 'Returns & Refunds', icon: RotateCcw },
      { to: '/admin/products', label: 'Products', icon: Package, badge: 'stock' },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
    ],
  },
  {
    label: 'Marketplace',
    items: [
      { to: '/admin/store-owners', label: 'Store Owners', icon: Building2 },
      { to: '/admin/seller-listings', label: 'Seller Listings', icon: Store },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/supplier-products', label: 'Supplier Products', icon: ClipboardCheck },
      { to: '/admin/marketplace-settings', label: 'Marketplace Settings', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/blog', label: 'Blog', icon: Newspaper },
      { to: '/admin/messages', label: 'Messages', icon: Inbox, badge: 'messages' },
      { to: '/admin/subscribers', label: 'Subscribers', icon: MailOpen },
    ],
  },
  {
    label: 'Finance & Accounts',
    items: [
      { to: '/admin/suppliers', label: 'Suppliers', icon: Truck },
      { to: '/admin/purchases', label: 'Purchases', icon: ClipboardList },
      { to: '/admin/inventory', label: 'Inventory & Stock', icon: Boxes },
      { to: '/admin/supplier-payables', label: 'Supplier Payables', icon: Wallet },
      { to: '/admin/customer-receivables', label: 'Customer Receivables', icon: Users },
      { to: '/admin/expenses', label: 'Expenses', icon: Receipt },
      { to: '/admin/transactions', label: 'Payments & Transactions', icon: ArrowLeftRight },
      { to: '/admin/bank-gateway-accounts', label: 'Bank & Gateway Accounts', icon: Landmark },
      { to: '/admin/accounting/accounts', label: 'Chart of Accounts', icon: ListTree },
      { to: '/admin/accounting/journal-entries', label: 'Journal Entries', icon: FileText },
      { to: '/admin/accounting/general-ledger', label: 'General Ledger', icon: BookOpen },
      { to: '/admin/accounting/trial-balance', label: 'Trial Balance', icon: Scale },
      { to: '/admin/accounting/profit-loss', label: 'Profit & Loss', icon: TrendingUp },
      { to: '/admin/accounting/balance-sheet', label: 'Balance Sheet', icon: Landmark },
    ],
  },
  {
    label: 'Setup',
    items: [
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const BADGE_LABELS = {
  orders: 'need attention',
  messages: 'unread',
  stock: 'low-stock alerts',
};

const DESKTOP_QUERY = '(min-width: 64rem)';

const subscribe = (callback) => {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
};

const getIsDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

/** Fixed sidebar on desktop, slide-in drawer on mobile. */
export default function AdminSidebar({ open, onClose, storeLogo }) {
  const { orders, products } = useShop();
  const { messages } = useContent();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isDesktop = useSyncExternalStore(subscribe, getIsDesktop);

  const badges = {
    orders: orders.filter(needsAction).length,
    messages: countUnread(messages),
    stock: products.filter(
      (product) => (product.stockQuantity ?? (product.inStock ? 25 : 0)) < 5,
    ).length,
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-ink/50 transition-opacity lg:hidden print:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="admin-menu"
        aria-label="Admin menu"
        inert={!isDesktop && !open}
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-ink text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 print:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-white/10 px-5">
          <Link
            to="/admin"
            onClick={onClose}
            className="flex min-w-0 items-center gap-2.5"
            aria-label={`${BRAND.name} admin — dashboard`}
          >
            {storeLogo ? (
              <span className="flex h-10 max-w-[190px] items-center overflow-hidden">
                <img
                  src={storeLogo}
                  alt="Store logo"
                  className="h-full max-w-full object-contain"
                />
              </span>
            ) : (
              <>
                <span className="font-serif text-[22px] tracking-[0.02em]">
                  {BRAND.name}
                </span>
                <span className="rounded bg-gold px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                  Admin
                </span>
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          className="flex-1 space-y-6 overflow-y-auto px-3 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Admin sections"
        >
          {NAV_GROUPS.map((group) => (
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
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex h-11 items-center gap-3 rounded-md px-3 text-[14px] font-medium transition-colors ${
                          isActive
                            ? 'bg-white/12 text-white'
                            : 'text-white/70 hover:bg-white/5 hover:text-white'
                        }`
                      }
                    >
                      <Icon
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.8}
                      />

                      {label}

                      {badge && badges[badge] > 0 && (
                        <span
                          className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-semibold text-white"
                          aria-label={`${badges[badge]} ${BADGE_LABELS[badge]}`}
                        >
                          {badges[badge]}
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
            onClick={handleLogout}
            className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-[14px] text-white/70 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.8} />
            Log out
          </button>

          <p className="truncate px-3 pt-2 text-[12px] text-white/45">
            {user?.email}
          </p>
        </div>
      </aside>
    </>
  );
}
