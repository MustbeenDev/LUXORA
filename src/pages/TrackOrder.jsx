
import { useCallback, useEffect, useState } from 'react';
import {
  CircleAlert,
  LoaderCircle,
  PackageSearch,
} from 'lucide-react';
import { useLocation, useSearchParams } from 'react-router';
import { TextField } from '../componentscopy/checkout/FormFields';
import Container from '../componentscopy/common/Container';
import OrderTrackingCard from '../componentscopy/info/OrderTrackingCard';
import PageHero from '../componentscopy/info/PageHero';
import SupportCta from '../componentscopy/info/SupportCta';
import { BRAND } from '../data/siteConfig';
import { useAuth } from '../hooks/useAuth';
import { useMyOrders } from '../hooks/useMyOrders';
import { trackOrder } from '../services/orderService';
import { scrollToSection } from '../utils/scroll';
import { isValidEmail, isValidPhone } from '../utils/validation';

/** 10–15 digits, written with only numbers, spaces, +, - or brackets. */
const isPhoneNumber = (value) =>
  /^[+\d\s()-]+$/.test(value) &&
  /\d{10}/.test(value.replace(/\D/g, '')) &&
  isValidPhone(value);

function validate({ orderNumber, contact }) {
  const errors = {};

  if (!orderNumber.trim()) {
    errors.orderNumber = 'Please enter your order number.';
  } else if (!/^#?\s*lx-?\s*\d{4,}$/i.test(orderNumber.trim())) {
    errors.orderNumber = 'Order numbers look like LX-1234567.';
  }

  const value = contact.trim();

  if (!value) {
    errors.contact = 'Please enter your email or phone number.';
  } else if (
    value.includes('@')
      ? !isValidEmail(value)
      : !isPhoneNumber(value)
  ) {
    errors.contact = 'Please enter a valid email address or phone number.';
  }

  return errors;
}

/**
 * Route: /track-order
 * Opens pre-filled from links like /track-order?order=LX-1234567
 * (+ the email in router state).
 */
export default function TrackOrder() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const [form, setForm] = useState(() => ({
    orderNumber: searchParams.get('order') ?? '',
    contact: location.state?.email ?? user?.email ?? '',
  }));

  const [startWith] = useState(() =>
    form.orderNumber && form.contact ? form : null
  );

  const [errors, setErrors] = useState({});
  const [searching, setSearching] = useState(Boolean(startWith));
  const [result, setResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  const myOrders = useMyOrders(Boolean(user)).orders.slice(0, 3);

  const update = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }
  };

  const findOrder = useCallback(
    (values) =>
      trackOrder(values.orderNumber, values.contact)
        .then(
          (order) => ({
            order,
            problem: '',
          }),
          (error) =>
            error.status === 404
              ? {
                  order: 'not-found',
                  problem: '',
                }
              : {
                  order: null,
                  problem: error.message,
                }
        )
        .then(({ order, problem }) => {
          setResult(order);
          setLookupError(problem);
          setSearching(false);

          if (window.innerWidth < 1024) {
            requestAnimationFrame(() =>
              scrollToSection('tracking-result')
            );
          }
        }),
    []
  );

  useEffect(() => {
    if (startWith) {
      findOrder(startWith);
    }
  }, [startWith, findOrder]);

  const lookUp = (values) => {
    setSearching(true);
    setResult(null);
    setLookupError('');
    findOrder(values);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (nextErrors.orderNumber) {
      document.getElementById('track-orderNumber')?.focus();
    } else if (nextErrors.contact) {
      document.getElementById('track-contact')?.focus();
    } else {
      lookUp(form);
    }
  };

  const trackMyOrder = (order) => {
    const values = {
      orderNumber: order.id,
      contact: order.contact?.email || '',
    };

    setForm(values);
    setErrors({});

    if (!values.contact) {
      setErrors({
        contact: 'Please enter your email or phone number.',
      });
      return;
    }

    lookUp(values);
  };

  return (
    <>
      <title>{`Track Your Order | ${BRAND.name}`}</title>

      <PageHero
        eyebrow="Order Status"
        label="Track Order"
        title="Track your order"
        text="Enter your order number and the email address or phone number you used at checkout."
      />

      <Container className="py-12 lg:py-16">
        <div className="grid items-start gap-8 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-10">
          <section
            aria-label="Find your order"
            className="rounded-lg border border-line bg-card p-5 sm:p-7 lg:sticky lg:top-[86px]"
          >
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-4"
            >
              <TextField
                idPrefix="track"
                name="orderNumber"
                label="Order number"
                placeholder="LX-1234567"
                autoComplete="off"
                value={form.orderNumber}
                onChange={(event) =>
                  update('orderNumber', event.target.value)
                }
                error={errors.orderNumber}
              />

              <TextField
                idPrefix="track"
                name="contact"
                label="Email or phone number"
                placeholder="you@example.com"
                autoComplete="email"
                value={form.contact}
                onChange={(event) =>
                  update('contact', event.target.value)
                }
                error={errors.contact}
              />

              <button
                type="submit"
                disabled={searching}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ink text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:opacity-80"
              >
                {searching ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <PackageSearch className="h-4 w-4" />
                )}

                {searching
                  ? 'Finding your order…'
                  : 'Track Order'}
              </button>
            </form>

            <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
              Your order number is in your confirmation email and starts with{' '}
              <span className="font-semibold text-ink">LX-</span>.
            </p>

            {myOrders.length > 0 && (
              <div className="mt-6 border-t border-line pt-5">
                <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-gold">
                  Your recent orders
                </p>

                <ul className="mt-3 flex flex-wrap gap-2">
                  {myOrders.map((order) => (
                    <li key={order.id}>
                      <button
                        type="button"
                        onClick={() => trackMyOrder(order)}
                        className="h-9 rounded-full border border-line bg-page px-3.5 text-[12.5px] font-medium text-ink hover:border-ink"
                      >
                        #{order.id}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <div className="min-w-0">
            {result && result !== 'not-found' && (
              <div id="tracking-result" className="scroll-mt-24">
                <OrderTrackingCard order={result} />
              </div>
            )}

            {result === 'not-found' && (
              <div
                id="tracking-result"
                role="alert"
                className="scroll-mt-24 flex gap-4 rounded-lg border border-gold/40 bg-gold/10 p-5 sm:p-6"
              >
                <CircleAlert
                  className="h-6 w-6 shrink-0 text-gold"
                  strokeWidth={1.8}
                />

                <div>
                  <h2 className="text-[15px] font-semibold text-ink">
                    We couldn’t find that order
                  </h2>

                  <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                    Please check the order number in your confirmation email and use the same email address or phone number you entered at checkout.
                  </p>
                </div>
              </div>
            )}

            {lookupError && (
              <div
                id="tracking-result"
                role="alert"
                className="scroll-mt-24 flex gap-4 rounded-lg border border-gold/40 bg-gold/10 p-5 sm:p-6"
              >
                <CircleAlert
                  className="h-6 w-6 shrink-0 text-gold"
                  strokeWidth={1.8}
                />

                <div>
                  <h2 className="text-[15px] font-semibold text-ink">
                    We couldn’t check your order
                  </h2>

                  <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                    {lookupError}
                  </p>
                </div>
              </div>
            )}

            {!result && !lookupError && (
              <div className="flex flex-col items-center rounded-lg border border-dashed border-line bg-card/60 px-6 py-16 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
                  <PackageSearch
                    className="h-7 w-7 text-ink"
                    strokeWidth={1.5}
                  />
                </span>

                <h2 className="mt-5 font-serif text-[26px] text-ink">
                  Your order status will appear here
                </h2>

                <p className="mt-2 max-w-sm text-[14px] text-muted">
                  See where your order is, what’s in it and when it’s expected to arrive.
                </p>
              </div>
            )}

            <SupportCta
              className="mt-8"
              title="Questions about your delivery?"
            />
          </div>
        </div>
      </Container>
    </>
  );
}
