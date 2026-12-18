import { useCallback, useEffect, useState } from 'react';
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  X,
  LoaderCircle,
  Store,
  AlertCircle,
  RefreshCw,
  Plus,
  Search,
  Boxes,
  Pencil,
  Save,
  XCircle,
  UserRound,
  Wallet,
  ShoppingCart,
  Building2,
  Tags,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { useApiData } from '../../hooks/useApiData';
import { fetchPublicCategories } from '../../services/marketplaceApi';
import { api } from '../../services/api';
import CategoryPicker from '../common/CategoryPicker';
import PortalShell from '../portal/PortalShell';
import PortalAuthFrame, { AuthError, AuthLabel, authButtonClass, authInputClass } from '../portal/PortalAuthFrame';
import { AdminPageHeader } from '../admin/AdminUI';
import { adminButton } from '../admin/adminStyles';
import { validatePassword } from '../../utils/validation';
import ResetPassword from '../../pages/ResetPassword';
import SellerInventory from './SellerInventory';
import SellerProfile from './SellerProfile';
import {
  SellerDashboard,
  SellerEarnings,
  SellerOrderDetail,
  SellerOrders,
  SellerPurchases,
  SellerStoreProfile,
} from './SellerBusinessPages';

import {
  fetchSellerListings,
  fetchSellerCatalog,
  createSellerListing,
  updateSellerListing,
} from '../../services/sellerService';

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value) || 0);

const getError = (error) =>
  error?.message ||
  'Something went wrong.';

const getList = (result, key) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.[key])) return result[key];
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.products)) return result.products;
  return [];
};

/** Active, approved categories (the same list the shop uses). */
function useCategories() {
  const { data } = useApiData(fetchPublicCategories, 'categories');
  return Array.isArray(data?.categories) ? data.categories : [];
}

/** "Furniture › Sofas" from the category list (falls back to a readable slug). */
function categoryName(categories, slug) {
  if (!slug) return '—';
  const bySlug = new Map(categories.map((category) => [category.slug, category]));
  const names = [];
  let current = bySlug.get(slug);
  while (current && names.length < 4) {
    names.unshift(current.name);
    current = current.parentSlug ? bySlug.get(current.parentSlug) : null;
  }
  return names.length ? names.join(' › ') : String(slug).replaceAll('-', ' ');
}

const pickerSelectClass =
  'h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

// Same listing status colours as Admin → Seller Listings.
const LISTING_STATUS = {
  pending: 'bg-amber-50 text-amber-700',
  active: 'bg-green-50 text-green-700',
  rejected: 'bg-red-50 text-red-700',
  inactive: 'bg-stone-100 text-stone-600',
};

function Loading() {
  return (
    <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted" role="status">
      <LoaderCircle className="h-5 w-5 animate-spin" />
      Loading…
    </div>
  );
}

function ErrorMessage({ message, retry }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
      <div className="flex items-center gap-2">
        <AlertCircle size={18} />
        {message || 'Something went wrong.'}
      </div>

      {retry && (
        <button
          onClick={retry}
          className="mt-3 inline-flex items-center gap-2 font-semibold"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      )}
    </div>
  );
}

function StoreOwnerLogin() {
  const { sellerLogin, user, isSeller } = useAuth();
  const isAdmin = user?.role === 'admin';

  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAdmin || isSeller) {
    return <Navigate to="/seller" replace />;
  }

  const submit = async (event) => {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      await sellerLogin({ email, password });

      navigate('/seller', { replace: true });
    } catch (problem) {
      setError(getError(problem));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalAuthFrame
      eyebrow="Seller portal"
      title="Sign in to manage your store"
      pageTitle="Seller login"
      footer={
        <p className="mt-6 text-center text-[13.5px] text-muted">
          New to LUXORA?{' '}
          <Link to="/seller/register" className="font-medium text-olive underline underline-offset-4 hover:text-ink">
            Create a seller account
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <AuthError>{error}</AuthError>

        <div>
          <AuthLabel htmlFor="seller-email">Email address</AuthLabel>
          <input
            id="seller-email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@yourstore.com"
            className={authInputClass}
          />
        </div>

        <div>
          <AuthLabel htmlFor="seller-password">Password</AuthLabel>
          <input
            id="seller-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            className={authInputClass}
          />
        </div>

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-[13px] font-medium text-olive underline underline-offset-4 hover:text-ink"
          >
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={loading} className={authButtonClass}>
          {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
    </PortalAuthFrame>
  );
}

function SellerRegister() {
  const {
    registerSeller,
    activateSeller,
    user,
    isSeller,
  } = useAuth();
  const isAdmin = user?.role === 'admin';

  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    storeName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [existingAccount, setExistingAccount] = useState(false);

  if (isAdmin || isSeller) {
    return <Navigate to="/seller" replace />;
  }

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();

    setError('');

    if (existingAccount) {
      setLoading(true);

      try {
        await activateSeller({
          email: form.email,
          password: form.password,
        });

        navigate('/seller', { replace: true });
      } catch (problem) {
        setError(getError(problem));
      } finally {
        setLoading(false);
      }

      return;
    }

    const passwordError = validatePassword(form.password);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await registerSeller(form);

      navigate('/seller', { replace: true });
    } catch (problem) {
      setError(getError(problem));
    } finally {
      setLoading(false);
    }
  };

  const inputClass = authInputClass;

  return (
    <PortalAuthFrame
      eyebrow="Seller portal"
      title={existingAccount ? 'Activate seller access' : 'Create your seller account'}
      description={
        existingAccount
          ? 'Use your existing LUXORA customer account.'
          : 'Join LUXORA and manage your product listings.'
      }
      pageTitle="Seller registration"
      maxWidth="max-w-[520px]"
    >
        <form onSubmit={submit} className="space-y-4">
          {!existingAccount && (
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                name="firstName"
                required
                maxLength={50}
                value={form.firstName}
                onChange={updateField}
                placeholder="First name"
                aria-label="First name"
                className={inputClass}
              />

              <input
                name="lastName"
                required
                maxLength={50}
                value={form.lastName}
                onChange={updateField}
                placeholder="Last name"
                aria-label="Last name"
                className={inputClass}
              />
            </div>
          )}

          <input
            name="email"
            type="email"
            required
            maxLength={254}
            value={form.email}
            onChange={updateField}
            placeholder="Email address"
            aria-label="Email address"
            className={inputClass}
          />

          {!existingAccount && (
            <input
              name="storeName"
              maxLength={80}
              value={form.storeName}
              onChange={updateField}
              placeholder="Store name (shown to customers)"
              aria-label="Store name"
              className={inputClass}
            />
          )}

          {!existingAccount && (
            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={updateField}
              placeholder="Phone (optional)"
              aria-label="Phone (optional)"
              className={inputClass}
            />
          )}

          <input
            name="password"
            type="password"
            required
            autoComplete={
              existingAccount ? 'current-password' : 'new-password'
            }
            value={form.password}
            onChange={updateField}
            placeholder={
              existingAccount
                ? 'Current account password'
                : 'Password (8+ characters, letter and number)'
            }
            aria-label="Password"
            className={inputClass}
          />

          {!existingAccount && (
            <input
              name="confirmPassword"
              type="password"
              required
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={updateField}
              placeholder="Confirm password"
              aria-label="Confirm password"
              className={inputClass}
            />
          )}

          <AuthError>{error}</AuthError>

          <button type="submit" disabled={loading} className={authButtonClass}>
            {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}

            {loading
              ? existingAccount
                ? 'Activating...'
                : 'Creating account...'
              : existingAccount
                ? 'Activate seller access'
                : 'Create seller account'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setExistingAccount((current) => !current);
            setError('');
          }}
          className="mt-5 w-full text-center text-[13px] font-medium text-olive underline underline-offset-4 hover:text-ink"
        >
          {existingAccount
            ? 'Need a new account? Register as a seller'
            : 'Already have a LUXORA customer account? Activate seller access'}
        </button>

        <p className="mt-4 text-center text-[13.5px] text-muted">
          Already registered?{' '}
          <Link
            to="/seller/login"
            className="font-medium text-olive underline underline-offset-4 hover:text-ink"
          >
            Sign in
          </Link>
        </p>
    </PortalAuthFrame>
  );
}

function Listings() {
  const categories = useCategories();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    price: '',
    stockQuantity: '',
    category: '',
  });
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await fetchSellerListings();

      setListings(getList(result, 'listings'));
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (listing) => {
    setEditingId(listing._id);

    setForm({
      price: String(listing.price ?? ''),
      stockQuantity: String(listing.stockQuantity ?? 0),
      category: listing.suggestedCategory || listing.product?.category || '',
    });

    setNotice('');
  };

  const saveEdit = async (event) => {
    event.preventDefault();

    if (!editingId) return;

    const price = Number(form.price);
    const stockQuantity = Number(form.stockQuantity);

    if (!Number.isFinite(price) || price <= 0) {
      setNotice('Enter a valid price greater than zero.');
      return;
    }

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      setNotice(
        'Stock must be a whole number and cannot be negative.'
      );
      return;
    }

    setSaving(true);
    setNotice('');

    const editing = listings.find((listing) => listing._id === editingId);

    try {
      const result = await updateSellerListing(editingId, {
        price,
        stockQuantity,
        ...(form.category && !editing?.categoryLocked ? { category: form.category } : {}),
      });

      setEditingId('');
      setNotice(result?.message || 'Listing updated successfully.');

      await load();
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  if (error) {
    return <ErrorMessage message={error} retry={load} />;
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader title="My Listings" description="Manage your product prices, stock and category." />

      {notice && (
        <p className="rounded-lg border border-line bg-card p-3 text-sm text-ink" role="status">
          {notice}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {listings.length === 0 ? (
          <div className="col-span-full rounded-lg border border-dashed border-line bg-card p-10 text-center">
            <Package
              className="mx-auto text-olive"
              size={32}
            />

            <p className="mt-3 font-semibold text-ink">
              No listings yet
            </p>

            <p className="mt-1 text-sm text-muted">
              Browse the catalog to add products to your store.
            </p>
          </div>
        ) : (
          listings.map((listing, index) => (
            <div
              key={listing._id ?? index}
              className="rounded-lg border border-line bg-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-bold text-ink">
                  {listing.product?.name ??
                    listing.productName ??
                    listing.name ??
                    'Product'}
                </h3>

                <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold capitalize ${LISTING_STATUS[listing.status] || LISTING_STATUS.pending}`}>
                  {listing.status ?? 'pending'}
                </span>
              </div>

              {editingId === listing._id ? (
                <form
                  onSubmit={saveEdit}
                  className="mt-4 space-y-3"
                >
                  <label className="block text-xs font-semibold text-muted">
                    Selling price

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={form.price}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          price: event.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-md border border-line bg-card px-3 py-2 text-[13.5px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-muted">
                    Stock quantity

                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={form.stockQuantity}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          stockQuantity: event.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-md border border-line bg-card px-3 py-2 text-[13.5px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
                    />
                  </label>

                  <div className="text-xs font-semibold text-muted">
                    <CategoryPicker
                      key={listing._id}
                      idPrefix={`listing-${listing._id}-category`}
                      categories={categories}
                      value={form.category}
                      disabled={Boolean(listing.categoryLocked)}
                      layout="stack"
                      selectClassName={pickerSelectClass}
                      labelClassName="mb-1 block text-xs font-semibold text-muted"
                      onChange={(category) =>
                        setForm((current) => ({ ...current, category }))
                      }
                    />

                    <span className="mt-1 block font-normal text-muted">
                      {listing.categoryLocked
                        ? 'Chosen by the first store selling this product.'
                        : listing.status === 'active'
                          ? 'A new category applies right away.'
                          : 'Applied when LUXORA approves your listing.'}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      disabled={saving}
                      className={`${adminButton.primary} flex-1`}
                    >
                      {saving ? (
                        <LoaderCircle
                          size={15}
                          className="animate-spin"
                        />
                      ) : (
                        <Save size={15} />
                      )}

                      Save
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingId('')}
                      className={adminButton.secondary}
                    >
                      <XCircle size={17} />
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="mt-3 text-[20px] font-semibold tracking-tight text-ink">
                    {money(listing.price)}
                  </p>

                  <div className="mt-3 flex justify-between text-sm text-muted">
                    <span>Available stock</span>

                    <span className="font-semibold text-ink">
                      {listing.stockQuantity ?? 0}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between gap-3 text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Tags size={14} />
                      Category
                    </span>

                    <span className="text-right font-semibold text-ink">
                      {categoryName(categories, listing.product?.category)}
                    </span>
                  </div>

                  {listing.categoryLocked ? (
                    <p className="mt-2 rounded-lg bg-sand/50 px-3 py-2 text-xs text-muted">
                      Category chosen by the first store selling this product.
                    </p>
                  ) : (
                    listing.status !== 'active' &&
                    listing.suggestedCategory &&
                    listing.suggestedCategory !== listing.product?.category && (
                      <p className="mt-2 rounded-lg bg-gold/10 px-3 py-2 text-xs text-olive">
                        You chose “{categoryName(categories, listing.suggestedCategory)}”. It is applied when
                        LUXORA approves your listing.
                      </p>
                    )
                  )}

                  <button
                    onClick={() => startEdit(listing)}
                    className={`${adminButton.secondary} mt-4 w-full`}
                  >
                    <Pencil size={15} />
                    Edit listing
                  </button>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Catalog() {
  const categories = useCategories();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [categoryLocked, setCategoryLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [listedIds, setListedIds] = useState(() => new Set());

  // Another store already selling a product decides its category; ask the server.
  const checkCategoryLock = async (product) => {
    setCategoryLocked(false);
    try {
      const result = await api.get(`/seller/catalog/${product.id ?? product._id}/category`);
      if (result?.locked) {
        setCategoryLocked(true);
        setCategory(result.category || product.category || '');
      }
    } catch {
      // If the check fails the server still enforces the rule on submit.
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [result, mine] = await Promise.all([
        fetchSellerCatalog(),
        fetchSellerListings(),
      ]);

      setProducts(getList(result, 'products'));

      // Products this Store Owner already sells (any status).
      const ids = new Set();
      for (const listing of getList(mine, 'listings')) {
        if (listing.product?.id !== undefined) ids.add(String(listing.product.id));
        if (listing.product?._id) ids.add(String(listing.product._id));
      }
      setListedIds(ids);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isListed = (product) =>
    Boolean(product.sellerListingId) ||
    (product.id !== undefined && listedIds.has(String(product.id))) ||
    (product._id !== undefined && listedIds.has(String(product._id)));

  const filtered = products.filter((product) =>
    String(product.name ?? '')
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const resetForm = () => {
    setSelected(null);
    setPrice('');
    setStock('10');
    setSku('');
    setCategory('');
    setCategoryLocked(false);
  };

  const submit = async (event) => {
    event.preventDefault();

    if (!selected) return;

    // Accept both MongoDB _id and numeric catalog id.
    const productId = selected._id ?? selected.id;

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (
      productId === undefined ||
      productId === null ||
      String(productId).trim() === ''
    ) {
      setNotice(
        'Catalog product ID is missing. Please refresh the catalog.'
      );
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setNotice('Enter a valid selling price.');
      return;
    }

    if (
      !Number.isInteger(parsedStock) ||
      parsedStock < 0
    ) {
      setNotice(
        'Enter a valid whole-number stock quantity.'
      );
      return;
    }

    if (!category) {
      setNotice('Choose a category for this product, down to the last level (e.g. Furniture › Sofas).');
      return;
    }

    setSaving(true);
    setNotice('');

    try {
      await createSellerListing({
        productId,
        price: parsedPrice,
        stockQuantity: parsedStock,
        sellerSKU: sku.trim(),
        ...(categoryLocked ? {} : { category }),
      });

      setNotice(
        'Listing submitted. It goes live, in your chosen category, when LUXORA approves it.'
      );

      resetForm();

      // Refresh catalog after creation.
      await load();
    } catch (err) {
      setNotice(getError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  if (error) {
    return <ErrorMessage message={error} retry={load} />;
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Product Catalog" description="Select catalog products to create your store listings." />

      {notice && (
        <div className="rounded-lg border border-line bg-card p-3 text-sm text-ink" role="status">
          {notice}
        </div>
      )}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search catalog products..."
          className="h-10 w-full max-w-md rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
        />
      </div>

      {selected && (
        <form
          onSubmit={submit}
          className="rounded-lg border border-line bg-card p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted">
                Create listing for
              </p>

              <h3 className="font-bold text-ink">
                {selected.name}
              </h3>
            </div>

            <button
              type="button"
              onClick={resetForm}
              aria-label="Close listing form"
            >
              <X size={19} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold text-muted">
              Selling price (USD)

              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={price}
                onChange={(event) =>
                  setPrice(event.target.value)
                }
                className="mt-2 h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </label>

            <label className="text-sm font-semibold text-muted">
              Initial stock

              <input
                type="number"
                min="0"
                step="1"
                required
                value={stock}
                onChange={(event) =>
                  setStock(event.target.value)
                }
                className="mt-2 h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </label>

            <label className="text-sm font-semibold text-muted">
              Seller SKU

              <input
                value={sku}
                onChange={(event) =>
                  setSku(event.target.value)
                }
                placeholder="Optional"
                className="mt-2 h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </label>

          </div>

          <div className="mt-4">
            <CategoryPicker
              key={`${selected?.id ?? selected?._id}-${categoryLocked}`}
              idPrefix="new-listing-category"
              categories={categories}
              value={category}
              onChange={setCategory}
              disabled={categoryLocked}
              selectClassName={pickerSelectClass}
              labelClassName="mb-2 block text-sm font-semibold text-muted"
            />
          </div>

          <p className="mt-3 text-xs text-muted">
            {categoryLocked
              ? 'Another store already sells this product and chose its category, so your listing uses the same one.'
              : 'Choose where this product should appear in the shop. Your category is applied when LUXORA approves your listing.'}
          </p>

          <button
            disabled={saving}
            className={`${adminButton.primary} mt-5`}
          >
            {saving && (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            )}

            {saving ? 'Submitting...' : 'Create Listing'}
          </button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.length === 0 ? (
          <p className="col-span-full rounded-lg bg-card p-8 text-center text-sm text-muted">
            No catalog products found.
          </p>
        ) : (
          filtered.map((product, index) => {
            const productId = String(
              product._id ?? product.id ?? index
            );

            const alreadyListed = isListed(product);

            return (
              <div
                key={productId}
                className="rounded-lg border border-line bg-card p-5"
              >
                <h3 className="font-bold text-ink">
                  {product.name ?? 'Product'}
                </h3>

                <p className="mt-2 text-sm text-muted">
                  Catalog ID: {product.id ?? product._id ?? '—'}
                </p>

                <p className="mt-2 text-sm text-muted">
                  Catalog price: {money(product.price)}
                </p>

                <p className="mt-2 text-sm text-muted">
                  Category: {categoryName(categories, product.category)}
                </p>

                <button
                  disabled={alreadyListed || saving}
                  onClick={() => {
                    setSelected(product);
                    setPrice(String(product.price ?? ''));
                    setStock('10');
                    setSku('');
                    setCategory(product.category || '');
                    setNotice('');
                    checkCategoryLock(product);
                  }}
                  className={`${adminButton.primary} mt-4 w-full`}
                >
                  <Plus size={16} />

                  {alreadyListed
                    ? 'Already listed'
                    : 'Add to my store'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

const SELLER_NAV = [
  {
    label: 'Store',
    items: [
      { to: '/seller', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/seller/orders', label: 'My Orders', icon: ShoppingBag },
    ],
  },
  {
    label: 'Products',
    items: [
      { to: '/seller/catalog', label: 'Product Catalog', icon: Store },
      { to: '/seller/listings', label: 'My Listings', icon: Package },
      { to: '/seller/inventory', label: 'Inventory', icon: Boxes },
      { to: '/seller/purchases', label: 'Buy Stock', icon: ShoppingCart },
    ],
  },
  {
    label: 'Finance',
    items: [{ to: '/seller/earnings', label: 'Earnings & Payouts', icon: Wallet }],
  },
  {
    label: 'Setup',
    items: [
      { to: '/seller/store', label: 'Store Profile', icon: Building2 },
      { to: '/seller/profile', label: 'My Account', icon: UserRound },
    ],
  },
];

function PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    try {
      await logout?.();
    } finally {
      navigate('/seller/login', { replace: true });
    }
  };

  const name =
    user?.store?.name ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    'Store Owner';

  return (
    <PortalShell
      id="seller-menu"
      tag="Seller"
      panelLabel="Store Owner panel"
      homeTo="/seller"
      navGroups={SELLER_NAV}
      user={{ name, email: user?.email, picture: user?.profilePicture }}
      onLogout={signOut}
    >
      <Routes>
        <Route index element={<SellerDashboard />} />
        <Route path="orders" element={<SellerOrders />} />
        <Route path="orders/:orderNumber" element={<SellerOrderDetail />} />
        <Route path="purchases" element={<SellerPurchases />} />
        <Route path="earnings" element={<SellerEarnings />} />
        <Route path="store" element={<SellerStoreProfile />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="listings" element={<Listings />} />
        <Route path="inventory" element={<SellerInventory />} />
        <Route path="profile" element={<SellerProfile />} />

        <Route path="*" element={<Navigate to="/seller" replace />} />
      </Routes>
    </PortalShell>
  );
}

export default function StoreOwnerPortal() {
  const { user, isSeller } = useAuth();
  // The server lets Store Owners (seller) and the platform "admin" house store in.
  const isAdmin = user?.role === 'admin';

  const location = useLocation();

  if (location.pathname === '/seller/login') {
    return isAdmin || isSeller
      ? <Navigate to="/seller" replace />
      : <StoreOwnerLogin />;
  }

  if (location.pathname === '/seller/register') {
    return <SellerRegister />;
  }

  if (location.pathname === '/seller/reset-password') {
    return <ResetPassword />;
  }

  if (!isAdmin && !isSeller) {
    return <Navigate to="/seller/login" replace />;
  }

  return <PortalLayout />;
}