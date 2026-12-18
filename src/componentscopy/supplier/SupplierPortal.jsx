import { useEffect, useState } from 'react';
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
  useParams,
} from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Boxes,
  FolderTree,
  ShoppingCart,
  TrendingUp,
  CalendarDays,
  CheckCircle2,
  FileDown,
  CreditCard,
  LayoutDashboard,
  Package,
  ReceiptText,
  Search,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';

import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import PortalShell from '../portal/PortalShell';
import PortalAuthFrame, { AuthError, AuthLabel, authButtonClass, authInputClass } from '../portal/PortalAuthFrame';
import { AdminPageHeader, StatCard } from '../admin/AdminUI';
import { adminButton } from '../admin/adminStyles';
import {
  SupplierCustomers,
  SupplierSales,
  SupplierCustomerPayments,
  SupplierCustomerStatements,
} from './SupplierSalesPages';
import {
  SupplierAnalytics,
  SupplierCatalog,
  SupplierCategoriesPage,
  SupplierDemand,
  SupplierOrderDetail,
  SupplierOrders,
  SupplierOverview,
} from './SupplierMarketplacePages';
import SupplierForgotPassword from '../../pages/supplier/SupplierForgotPassword';
import SupplierResetPassword from '../../pages/supplier/SupplierResetPassword';

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

// Same status colours as the admin panel's pills.
const statusStyle = (status = '') => {
  const value = status.toLowerCase();

  if (['paid', 'completed', 'delivered'].includes(value)) {
    return 'bg-green-50 text-green-700';
  }

  if (['pending', 'partial', 'processing'].includes(value)) {
    return 'bg-amber-50 text-amber-700';
  }

  return 'bg-stone-100 text-stone-600';
};

// Admin panel styles (componentscopy/admin/adminStyles.js and AdminUI.jsx).
const inputClass =
  'w-full rounded-md border border-line bg-card px-3 py-2.5 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

const primaryButtonClass = adminButton.primary;

const panelClass = 'overflow-hidden rounded-lg border border-line bg-card';

function RequireSupplier() {
  const { user, isLoggedIn } = useAuth();

  if (!isLoggedIn) {
    return <Navigate to="/supplier/login" replace />;
  }

  if (user?.role !== 'supplier') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

function SupplierLogin() {
  const { user, supplierLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user?.role === 'supplier') {
    return <Navigate to="/supplier" replace />;
  }

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      const loggedInUser = await supplierLogin({
        email: email.trim(),
        password,
      });

      if (loggedInUser?.role !== 'supplier') {
        setError('This account does not have supplier access.');
        return;
      }

      navigate('/supplier', { replace: true });
    } catch (err) {
      setError(
        err?.message || 'Unable to sign in. Check your credentials.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalAuthFrame eyebrow="Supplier portal" title="Sign in to your supplier account" pageTitle="Supplier login">
      <form onSubmit={submit} noValidate className="space-y-5">
        <AuthError>{error}</AuthError>

        <div>
          <AuthLabel htmlFor="supplier-email">Email address</AuthLabel>
          <input
            id="supplier-email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className={authInputClass}
          />
        </div>

        <div>
          <AuthLabel htmlFor="supplier-password">Password</AuthLabel>
          <input
            id="supplier-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className={authInputClass}
          />
        </div>

        <div className="flex justify-end">
          <Link
            to="/supplier/forgot-password"
            className="text-[13px] font-medium text-olive underline underline-offset-4 hover:text-ink"
          >
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={loading} className={authButtonClass}>
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
    </PortalAuthFrame>
  );
}


const SUPPLIER_NAV = [
  {
    label: 'Workspace',
    items: [
      { to: '/supplier', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/supplier/orders', label: 'Product Orders', icon: ShoppingCart },
    ],
  },
  {
    label: 'Products',
    items: [
      { to: '/supplier/products', label: 'My Products', icon: Boxes },
      { to: '/supplier/categories', label: 'Categories', icon: FolderTree },
      { to: '/supplier/analytics', label: 'Product Analytics', icon: BarChart3 },
      { to: '/supplier/demand', label: 'Customer Demand', icon: TrendingUp },
    ],
  },
  {
    label: 'Finance & Accounts',
    items: [
      { to: '/supplier/purchases', label: 'Purchases', icon: Package },
      { to: '/supplier/payments', label: 'Payment History', icon: CreditCard },
      { to: '/supplier/statement', label: 'Account Statement', icon: ReceiptText },
    ],
  },
  {
    label: 'My Customers',
    items: [
      { to: '/supplier/customers', label: 'My Customers', icon: Users },
      { to: '/supplier/sales', label: 'My Sales', icon: ReceiptText },
      { to: '/supplier/customer-payments', label: 'Customer Payments', icon: Wallet },
      { to: '/supplier/customer-statements', label: 'Customer Statements', icon: FileDown },
    ],
  },
  {
    label: 'Setup',
    items: [{ to: '/supplier/profile', label: 'My Profile', icon: UserRound }],
  },
];

function SupplierLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/supplier/login', { replace: true });
  };

  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.name ||
    'Supplier';

  return (
    <PortalShell
      id="supplier-menu"
      tag="Supplier"
      panelLabel="Supplier panel"
      homeTo="/supplier"
      navGroups={SUPPLIER_NAV}
      user={{ name: fullName, email: user?.email, picture: user?.profilePicture }}
      onLogout={handleLogout}
    >
      <Outlet />
    </PortalShell>
  );
}



/** Same page heading as the admin panel. */
function PageHeading({ title, description, children }) {
  return <AdminPageHeader title={title} description={description} actions={children} />;
}

/** Same stat card as the admin panel. */
function SummaryCard({ title, value, note, icon }) {
  return <StatCard label={title} value={value} hint={note} icon={icon} />;
}


function PurchaseTable({ purchases, compact = false }) {
  if (!purchases?.length) {
    return (
      <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-orange-50 text-gold">
          <Package size={28} />
        </div>
        <h3 className="text-sm font-semibold text-ink">
          No purchases yet
        </h3>
        <p className="mt-2 text-xs text-muted">
          Your purchases will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left">
        <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
          <tr>
            <th className="px-5 py-4 font-bold">Purchase</th>
            <th className="px-5 py-4 font-bold">Order date</th>
            <th className="px-5 py-4 font-bold">Total</th>
            <th className="px-5 py-4 font-bold">Paid</th>
            <th className="px-5 py-4 font-bold">Balance</th>
            <th className="px-5 py-4 font-bold">Status</th>
            {!compact && <th className="px-5 py-4 font-bold">Details</th>}
          </tr>
        </thead>

        <tbody className="divide-y divide-line">
          {purchases.map((purchase, index) => (
            <tr
              key={purchase._id || purchase.purchaseNumber || index}
              className="transition hover:bg-page/60"
            >
              <td className="px-5 py-4 text-xs font-semibold text-ink">
                {purchase.purchaseNumber || 'Purchase'}
              </td>
              <td className="px-5 py-4 text-xs text-muted">
                {formatDate(purchase.orderDate)}
              </td>
              <td className="px-5 py-4 text-xs font-medium">
                {money(purchase.total)}
              </td>
              <td className="px-5 py-4 text-xs font-medium text-green-700">
                {money(purchase.amountPaid)}
              </td>
              <td className="px-5 py-4 text-xs font-medium">
                {money(purchase.balanceDue)}
              </td>
              <td className="px-5 py-4">
                <span
                  className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-bold capitalize ${statusStyle(
                    purchase.paymentStatus || purchase.status,
                  )}`}
                >
                  {purchase.paymentStatus || purchase.status || 'Pending'}
                </span>
              </td>
              {!compact && (
                <td className="px-5 py-4">
                  <NavLink
                    to={`/supplier/purchases/${purchase._id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-olive transition hover:bg-orange-50 hover:text-gold"
                  >
                    <ArrowRight size={18} />
                  </NavLink>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SupplierPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    api.get(`/supplier/purchases?page=${page}&limit=10`)
      .then((response) => {
        if (!active) return;
        setPurchases(response?.purchases || []);
        setPagination(response?.pagination || {});
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'Could not load purchases.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  const filtered = purchases.filter((purchase) =>
    String(purchase.purchaseNumber || '')
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <>
      <PageHeading
        eyebrow="PURCHASE MANAGEMENT"
        title="My Purchases"
        description="View and track your purchase orders."
      />

      <section className={panelClass}>
        <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">
              All purchases
            </h2>
            <p className="mt-1 text-xs text-muted">
              {pagination.total || 0} purchase records
            </p>
          </div>

          <div className="flex w-full items-center gap-2 rounded-lg border border-line bg-page/60 px-3 py-2.5 transition focus-within:border-gold focus-within:ring-4 focus-within:ring-gold/20 sm:w-72">
            <Search size={17} className="shrink-0 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search purchase number"
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-muted">
            Loading purchases...
          </div>
        ) : error ? (
          <p className="p-5 text-sm text-red-600">{error}</p>
        ) : (
          <>
            <PurchaseTable purchases={filtered} />

            <div className="flex flex-col justify-between gap-4 border-t border-line p-5 sm:flex-row sm:items-center">
              <span className="text-xs text-muted">
                Page {pagination.page || page} of {pagination.totalPages || 1}
              </span>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2.5 text-xs font-semibold transition hover:border-gold hover:bg-orange-50 disabled:opacity-40"
                >
                  <ArrowLeft size={15} /> Previous
                </button>

                <button
                  disabled={page >= (pagination.totalPages || 1)}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2.5 text-xs font-semibold transition hover:border-gold hover:bg-orange-50 disabled:opacity-40"
                >
                  Next <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}

function PurchaseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [purchase, setPurchase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api.get(`/supplier/purchases/${id}`)
      .then((response) => {
        if (active) setPurchase(response?.purchase || null);
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.message || 'Purchase could not be found.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted">
        Loading purchase...
      </div>
    );
  }

  if (error || !purchase) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {error || 'Purchase not found.'}
        <button
          onClick={() => navigate('/supplier/purchases')}
          className="mt-4 flex items-center gap-2 font-semibold underline underline-offset-4"
        >
          <ArrowLeft size={16} /> Back to purchases
        </button>
      </div>
    );
  }

  const excluded = new Set([
    '_id',
    '__v',
    'supplier',
    'notes',
    'createdAt',
    'updatedAt',
  ]);

  const fields = Object.entries(purchase).filter(
    ([key, value]) =>
      !excluded.has(key) &&
      value !== null &&
      value !== undefined &&
      typeof value !== 'object',
  );

  return (
    <>
      <button
        onClick={() => navigate('/supplier/purchases')}
        className="mb-6 flex items-center gap-2 rounded-lg text-sm font-medium text-muted transition hover:text-olive"
      >
        <ArrowLeft size={17} /> Back to purchases
      </button>

      <PageHeading
        eyebrow="PURCHASE DETAILS"
        title={purchase.purchaseNumber || 'Purchase order'}
        description="Complete information for this purchase."
      >
        <span
          className={`inline-flex rounded-full px-4 py-2 text-xs font-bold capitalize ${statusStyle(
            purchase.paymentStatus || purchase.status,
          )}`}
        >
          {purchase.paymentStatus || purchase.status || 'Pending'}
        </span>
      </PageHeading>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ['Total amount', purchase.total],
          ['Amount paid', purchase.amountPaid],
          ['Balance due', purchase.balanceDue],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg border border-line bg-card p-5"
          >
            <p className="text-xs font-medium text-muted">{label}</p>
            <strong className="mt-3 block text-2xl font-bold text-ink">
              {money(value)}
            </strong>
          </div>
        ))}
      </div>

      <section className={`${panelClass} mb-6`}>
        <div className="border-b border-line p-5">
          <h2 className="text-[15px] font-semibold text-ink">
            Purchase information
          </h2>
          <p className="mt-1 text-xs text-muted">
            Available purchase record fields
          </p>
        </div>

        <div className="grid grid-cols-1 p-4 sm:grid-cols-2 sm:p-6">
          {fields.map(([key, value]) => (
            <div
              key={key}
              className="min-w-0 border-b border-line p-4"
            >
              <p className="text-xs text-muted">
                {key
                  .replace(/([A-Z])/g, ' $1')
                  .replace(/^./, (letter) => letter.toUpperCase())}
              </p>
              <strong className="mt-2 block break-words text-sm text-ink">
                {key.toLowerCase().includes('date')
                  ? formatDate(value)
                  : typeof value === 'number' &&
                      /total|paid|due|amount|price/i.test(key)
                    ? money(value)
                    : String(value)}
              </strong>
            </div>
          ))}
        </div>
      </section>

      {Array.isArray(purchase.items) && (
        <section className={panelClass}>
          <div className="border-b border-line p-5">
            <h2 className="text-[15px] font-semibold text-ink">
              Purchase items
            </h2>
            <p className="mt-1 text-xs text-muted">
              Products included in this purchase
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left">
              <thead className="bg-page/60 text-xs text-muted">
                <tr>
                  <th className="p-4 font-semibold">Item</th>
                  <th className="p-4 font-semibold">Quantity</th>
                  <th className="p-4 font-semibold">Unit price</th>
                  <th className="p-4 font-semibold">Total</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {purchase.items.map((item, index) => (
                  <tr key={item._id || index} className="text-xs">
                    <td className="p-4 font-medium">
                      {item.name || item.title || item.productName || '—'}
                    </td>
                    <td className="p-4">{item.quantity ?? '—'}</td>
                    <td className="p-4">
                      {money(item.unitCost ?? item.unitPrice ?? item.price)}
                    </td>
                    <td className="p-4 font-semibold">
                      {money(
                        item.lineTotal ??
                          item.total ??
                          Number(item.quantity || 0) *
                            Number(item.unitCost ?? item.unitPrice ?? item.price ?? 0),
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

function SupplierProfile() {
  const { user } = useAuth();

  const [supplier, setSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api.get('/supplier/dashboard')
      .then((response) => {
        if (active) setSupplier(response?.supplier || null);
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.message || 'Could not load supplier profile.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.name ||
    supplier?.name ||
    'Supplier';

  const fields = [
    ['Full name', fullName],
    ['Email address', user?.email],
    ['Company name', supplier?.companyName],
    ['Supplier name', supplier?.name],
    ['Account role', user?.role],
  ].filter(([, value]) => value);

  return (
    <>
      <PageHeading
        eyebrow="ACCOUNT"
        title="My Profile"
        description="Your supplier account information."
      />

      {loading ? (
        <div className="py-16 text-center text-sm text-muted">
          Loading profile...
        </div>
      ) : error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <section className="rounded-lg border border-line bg-card p-6 sm:p-8">
          <div className="flex items-center gap-5 border-b border-line pb-7">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-ink text-2xl font-bold text-gold">
              {fullName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-ink">
                {fullName}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {supplier?.companyName || 'LUXORA Supplier'}
              </p>
              <span className="mt-3 inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">
                Active supplier
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 pt-6 sm:grid-cols-2">
            {fields.map(([label, value]) => (
              <div key={label} className="border-b border-line pb-4">
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-2 break-words text-sm font-semibold text-ink">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function useAllSupplierPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAll() {
      try {
        setLoading(true);
        setError('');

        const first = await api.get('/supplier/purchases?page=1&limit=100');
        const firstRows = first?.purchases || [];
        const totalPages = Math.max(
          1,
          Number(first?.pagination?.totalPages || 1),
        );
        const allRows = [...firstRows];

        for (let page = 2; page <= totalPages; page += 1) {
          const response = await api.get(
            `/supplier/purchases?page=${page}&limit=100`,
          );
          allRows.push(...(response?.purchases || []));
        }

        if (active) setPurchases(allRows);
      } catch (err) {
        if (active) {
          setError(
            err?.message ||
              'Could not load supplier records.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAll();

    return () => {
      active = false;
    };
  }, []);

  return { purchases, loading, error };
}

function SupplierPayments() {
  const { purchases, loading, error } = useAllSupplierPurchases();

  const rows = purchases.filter(
    (purchase) =>
      Number(purchase.amountPaid || 0) > 0 || purchase.paymentStatus,
  );

  return (
    <>
      <PageHeading
        eyebrow="FINANCIAL ACTIVITY"
        title="Payment History"
        description="Payments received and remaining balances against each supply purchase."
      />

      <div className="mb-5 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-800">
        <span className="shrink-0 font-bold">Note:</span>
        <span>
          The current purchase records provide cumulative amount-paid figures,
          not individual payment transactions. Exact payment dates and methods
          will appear once transaction-level payment records are added to the
          backend.
        </span>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted">
          Loading payment records...
        </div>
      ) : error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <section className={panelClass}>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left">
              <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="p-4 font-bold">Purchase</th>
                  <th className="p-4 font-bold">Recorded date</th>
                  <th className="p-4 font-bold">Received</th>
                  <th className="p-4 font-bold">Balance</th>
                  <th className="p-4 font-bold">Payment status</th>
                  <th className="p-4 font-bold">Method</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {rows.map((purchase) => (
                  <tr key={purchase._id} className="text-xs">
                    <td className="p-4 font-semibold">
                      {purchase.purchaseNumber || '—'}
                    </td>
                    <td className="p-4">
                      {formatDate(purchase.orderDate)}{' '}
                      <span className="text-muted">(purchase date)</span>
                    </td>
                    <td className="p-4 font-semibold text-green-700">
                      {money(purchase.amountPaid)}
                    </td>
                    <td className="p-4">{money(purchase.balanceDue)}</td>
                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-[10px] font-bold capitalize ${statusStyle(
                          purchase.paymentStatus || purchase.status,
                        )}`}
                      >
                        {purchase.paymentStatus ||
                          purchase.status ||
                          'Pending'}
                      </span>
                    </td>
                    <td className="p-4 text-muted">Not recorded</td>
                  </tr>
                ))}

                {!rows.length && (
                  <tr>
                    <td
                      colSpan="6"
                      className="p-10 text-center text-sm text-muted"
                    >
                      No payment records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

function SupplierStatement() {
  const { purchases, loading, error } = useAllSupplierPurchases();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const filtered = purchases.filter((purchase) => {
    const date = purchase.orderDate ? new Date(purchase.orderDate) : null;

    if (!date || Number.isNaN(date.getTime())) {
      return !from && !to;
    }

    const start = from ? new Date(`${from}T00:00:00`) : null;
    const end = to ? new Date(`${to}T23:59:59.999`) : null;

    return (!start || date >= start) && (!end || date <= end);
  });

  const totals = filtered.reduce(
    (sum, purchase) => ({
      supplies: sum.supplies + Number(purchase.total || 0),
      received: sum.received + Number(purchase.amountPaid || 0),
      balance:
        sum.balance +
        Number(
          purchase.balanceDue ??
            (Number(purchase.total || 0) -
              Number(purchase.amountPaid || 0)),
        ),
    }),
    { supplies: 0, received: 0, balance: 0 },
  );

  const downloadCsv = () => {
    const header = [
      'Purchase Number',
      'Supply Date',
      'Total Supplies',
      'Amount Received',
      'Outstanding Balance',
      'Payment Status',
    ];

    const rows = filtered.map((purchase) => [
      purchase.purchaseNumber || '',
      purchase.orderDate
        ? new Date(purchase.orderDate).toISOString().slice(0, 10)
        : '',
      Number(purchase.total || 0),
      Number(purchase.amountPaid || 0),
      Number(
        purchase.balanceDue ??
          (Number(purchase.total || 0) - Number(purchase.amountPaid || 0)),
      ),
      purchase.paymentStatus || purchase.status || '',
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = 'luxora-supplier-account-statement.csv';
    anchor.click();

    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeading
        eyebrow="ACCOUNTING"
        title="Account Statement"
        description="Review supply value, received amounts and outstanding balance for a selected period."
      >
        <button
          onClick={downloadCsv}
          disabled={loading || !!error || !filtered.length}
          className={primaryButtonClass}
        >
          <FileDown size={16} /> Download CSV
        </button>
      </PageHeading>

      <section className={`${panelClass} mb-5 p-5`}>
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
          <CalendarDays size={17} className="text-gold" />
          Statement period
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-muted">
            From
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={`${inputClass} mt-2`}
            />
          </label>

          <label className="text-xs font-medium text-muted">
            To
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={`${inputClass} mt-2`}
            />
          </label>
        </div>
      </section>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted">
          Preparing statement...
        </div>
      ) : error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <SummaryCard
              title="Total Supplies"
              value={money(totals.supplies)}
              note={`${filtered.length} purchase records`}
              icon={Package}
            />
            <SummaryCard
              title="Payments Received"
              value={money(totals.received)}
              note="Recorded cumulative payments"
              icon={CheckCircle2}
            />
            <SummaryCard
              title="Remaining Balance"
              value={money(totals.balance)}
              note="Outstanding against selected purchases"
              icon={Wallet}
            />
          </div>

          <section className={panelClass}>
            <div className="border-b border-line p-5">
              <h2 className="text-[15px] font-semibold text-ink">
                Purchase-wise statement
              </h2>
            </div>
            <PurchaseTable purchases={filtered} />
          </section>
        </>
      )}
    </>
  );
}

export default function SupplierPortal() {
  return (
    <Routes>
      <Route path="login" element={<SupplierLogin />} />
      <Route path="forgot-password" element={<SupplierForgotPassword />} />
      <Route path="reset-password" element={<SupplierResetPassword />} />

      <Route element={<RequireSupplier />}>
        <Route element={<SupplierLayout />}>
          <Route index element={<SupplierOverview />} />
          <Route path="orders" element={<SupplierOrders />} />
          <Route path="orders/:id" element={<SupplierOrderDetail />} />
          <Route path="analytics" element={<SupplierAnalytics />} />
          <Route path="demand" element={<SupplierDemand />} />
          <Route path="categories" element={<SupplierCategoriesPage />} />
          <Route path="purchases" element={<SupplierPurchases />} />
          <Route path="purchases/:id" element={<PurchaseDetails />} />
          <Route path="products" element={<SupplierCatalog />} />
          <Route path="payments" element={<SupplierPayments />} />
          <Route path="statement" element={<SupplierStatement />} />
          <Route path="customers" element={<SupplierCustomers />} />
          <Route path="sales" element={<SupplierSales />} />
          <Route
            path="customer-payments"
            element={<SupplierCustomerPayments />}
          />
          <Route
            path="customer-statements"
            element={<SupplierCustomerStatements />}
          />
          <Route path="profile" element={<SupplierProfile />} />
        </Route>
      </Route>
    </Routes>
  );
}