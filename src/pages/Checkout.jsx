import { useState } from 'react';
import { ArrowLeft, CircleAlert, LoaderCircle, Lock, ShoppingBag } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import AddressForm from '../componentscopy/checkout/AddressForm';
import CheckoutSteps from '../componentscopy/checkout/CheckoutSteps';
import CheckoutSummary from '../componentscopy/checkout/CheckoutSummary';
import DeliveryOptions from '../componentscopy/checkout/DeliveryOptions';
import PaymentMethods from '../componentscopy/checkout/PaymentMethods';
import Container from '../componentscopy/common/Container';
import { DEFAULT_COUNTRY, DEFAULT_PAYMENT_METHOD } from '../data/checkoutOptions';
import { BRAND } from '../data/siteConfig';
import { ONLINE_METHODS } from '../data/testPayments';
import { useShop } from '../hooks/useShop';
import { buildOrderRequest, getDeliveryCost, validateCheckout } from '../utils/checkout';
import { formatPrice } from '../utils/format';

const SAVED_INFO_KEY = 'luxora:checkout-info';
// Only contact + address are remembered (payment details are entered on the payment page, never here).
const SAVED_FIELDS = ['email', 'phone', 'firstName', 'lastName', 'address', 'apartment', 'city', 'province', 'postalCode', 'country'];

const INITIAL_FORM = {
  email: '',
  phone: '',
  country: DEFAULT_COUNTRY,
  firstName: '',
  lastName: '',
  address: '',
  apartment: '',
  city: '',
  province: '',
  postalCode: '',
  notes: '',
  saveInfo: true,
  delivery: 'standard',
  payment: DEFAULT_PAYMENT_METHOD,
};

const pick = (source) =>
  Object.fromEntries(SAVED_FIELDS.filter((field) => typeof source?.[field] === 'string').map((field) => [field, source[field]]));

function loadSavedInfo() {
  try {
    return pick(JSON.parse(window.localStorage.getItem(SAVED_INFO_KEY)));
  } catch {
    return {};
  }
}

function rememberInfo(form) {
  try {
    if (form.saveInfo) window.localStorage.setItem(SAVED_INFO_KEY, JSON.stringify(pick(form)));
    else window.localStorage.removeItem(SAVED_INFO_KEY);
  } catch {
    /* storage unavailable — nothing to remember */
  }
}

function EmptyCheckout() {
  return (
    <div className="flex flex-col items-center rounded-md border border-dashed border-line bg-card/60 px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
        <ShoppingBag className="h-7 w-7 text-ink" strokeWidth={1.5} />
      </span>
      <h2 className="mt-5 font-serif text-[28px] text-ink">Your cart is empty</h2>
      <p className="mt-2 max-w-sm text-[14px] text-muted">Add a few pieces to your cart before checking out.</p>
      <Link
        to="/shop"
        className="mt-7 inline-flex h-11 items-center gap-2 rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive"
      >
        <ArrowLeft className="h-4 w-4" />
        Continue Shopping
      </Link>
    </div>
  );
}

/** Route: /checkout */
export default function Checkout() {
  const { cartItems, cartTotals, placeOrder, refreshShopData } = useShop();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ ...INITIAL_FORM, ...loadSavedInfo() }));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const shipping = getDeliveryCost(form.delivery, cartTotals.shipping);
  const total = Math.round((cartTotals.subtotal - cartTotals.discount + shipping) * 100) / 100;
  const errorCount = Object.keys(errors).length;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const showErrors = (nextErrors) => {
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (!firstInvalid) return false;
    const field = document.getElementById(`checkout-${firstInvalid}`);
    field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field?.focus({ preventScroll: true });
    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || showErrors(validateCheckout(form))) return;

    setSubmitting(true);
    setServerError('');
    try {
      // The server prices the order again and saves it. Card, JazzCash and Easypaisa orders then go to
      // the payment page (LUXORA Pay); Cash on Delivery orders go straight to the confirmation.
      const { order, payment } = await placeOrder(buildOrderRequest({ form, cartItems, cartTotals, total }));
      rememberInfo(form);
      if (payment) navigate(`/pay/${payment.id}`, { replace: true });
      else navigate(`/order/${order.id}`, { replace: true, state: { order } });
    } catch (error) {
      setSubmitting(false);
      // Problems with a form field are shown under that field; anything else above the button.
      const fieldErrors = Object.entries(error.fields ?? {}).filter(([name]) => document.getElementById(`checkout-${name}`));
      if (error.status === 400 && fieldErrors.length) showErrors(Object.fromEntries(fieldErrors));
      else setServerError(error.message);
      // Something changed since the page opened (price, stock, coupon): load the latest so the totals are right.
      if (error.status === 409) refreshShopData().catch(() => {});
    }
  };

  return (
    <Container className="pb-16 lg:pb-20">
      <title>{`Checkout | ${BRAND.name}`}</title>
      <CheckoutSteps current="checkout" />

      <h1 className="font-serif text-[34px] leading-none text-ink sm:text-[40px]">Checkout</h1>

      {cartItems.length === 0 && !submitting ? (
        <div className="mt-8">
          <EmptyCheckout />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10 xl:gap-14">
          {/* Summary first on phones (collapsible), right column on desktop */}
          <div className="lg:order-2">
            <CheckoutSummary shipping={shipping} total={total} />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5 lg:order-1" aria-busy={submitting}>
            <AddressForm form={form} errors={errors} onChange={handleChange} />
            <DeliveryOptions
              value={form.delivery}
              onChange={(value) => handleChange('delivery', value)}
              cartShipping={cartTotals.shipping}
            />
            <PaymentMethods form={form} onChange={handleChange} total={total} />

            {serverError && errorCount === 0 && (
              <p role="alert" className="flex items-start gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
                <CircleAlert className="mt-px h-4 w-4 shrink-0 text-gold" />
                {serverError}
              </p>
            )}

            {errorCount > 0 && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink"
              >
                <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
                Please check the {errorCount} highlighted field{errorCount > 1 ? 's' : ''} above.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-md bg-ink text-[14.5px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                  Placing your order…
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  {ONLINE_METHODS.includes(form.payment) ? 'Continue to Payment' : 'Place Order'} · {formatPrice(total)}
                </>
              )}
            </button>

            <p className="text-center text-[12px] text-muted">
              By placing your order you agree to our{' '}
              <a href="/policies/terms" target="_blank" rel="noreferrer" className="text-ink underline underline-offset-2">
                Terms &amp; Conditions
              </a>{' '}
              and{' '}
              <a href="/policies/privacy" target="_blank" rel="noreferrer" className="text-ink underline underline-offset-2">
                Privacy Policy
              </a>
              .
            </p>

            <Link
              to="/cart"
              className="mx-auto flex w-fit items-center gap-2 text-[13px] font-medium text-ink hover:text-olive"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to cart
            </Link>
          </form>
        </div>
      )}
    </Container>
  );
}