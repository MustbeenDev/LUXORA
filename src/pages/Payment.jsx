import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Ban, CircleCheck, Clock, LoaderCircle, SearchX, XCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { CardCodeStep, CardForm } from '../componentscopy/payment/CardPayment';
import { MethodTabs, OrderSummary, PaymentError, PaymentHeader, ResultScreen, TestModePanel } from '../componentscopy/payment/PaymentParts';
import { WalletForm, WalletWaitingStep } from '../componentscopy/payment/WalletPayment';
import { GATEWAY_NAME, WALLET_METHODS } from '../data/testPayments';
import { BRAND } from '../data/siteConfig';
import * as paymentService from '../services/paymentService';
import { formatOrderDateTime } from '../utils/orders';
import { formatPrice } from '../utils/format';

const OPEN_STATES = ['open', 'authenticating', 'waiting'];
const RETURN_SECONDS = 5;
const STEP_DELAY_MS = 900;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const secondsUntil = (iso, now, offset) => (iso ? (new Date(iso).getTime() - (now + offset)) / 1000 : 0);

function useClock(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

function PageFrame({ title, children, wide = true }) {
  return (
    <div className="min-h-screen bg-page font-sans text-ink">
      <title>{title}</title>
      <meta name="robots" content="noindex" />
      <meta name="referrer" content="no-referrer" />
      <PaymentHeader />
      <main className={`mx-auto px-4 py-8 sm:px-6 lg:py-12 ${wide ? 'max-w-5xl' : 'max-w-lg'}`}>{children}</main>
    </div>
  );
}

const paidWith = (payment) =>
  payment.method === 'card' && payment.card
    ? `${payment.card.brand} ending in ${payment.card.last4}`
    : `${payment.method === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} · ${payment.walletNumber}`;

export default function Payment() {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [tab, setTab] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [pickedCard, setPickedCard] = useState(null);
  const [paidAt, setPaidAt] = useState(null);
  const wasOpen = useRef(false);

  const show = useCallback((next, receivedAt = Date.now()) => {
    if (next.payment.status === 'paid' && wasOpen.current) setPaidAt(Date.now());
    wasOpen.current = OPEN_STATES.includes(next.payment.status);
    setData({ ...next, offset: new Date(next.serverTime).getTime() - receivedAt });
    setLoadError(null);
  }, []);

  const refresh = useCallback(
    () =>
      paymentService
        .fetchPayment(paymentId)
        .then((next) => show(next))
        .catch((problem) => setLoadError({ status: problem.status, message: problem.message })),
    [paymentId, show],
  );

  useEffect(() => {
    let active = true;
    paymentService
      .fetchPayment(paymentId)
      .then((next) => active && show(next))
      .catch((problem) => active && setLoadError({ status: problem.status, message: problem.message }));
    return () => {
      active = false;
    };
  }, [paymentId, show]);

  const payment = data?.payment;
  const isOpen = Boolean(payment && OPEN_STATES.includes(payment.status));
  const now = useClock(isOpen || Boolean(paidAt));
  const offset = data?.offset ?? 0;
  const pageSecondsLeft = payment ? secondsUntil(payment.expiresAt, now, offset) : 0;
  const requestSecondsLeft = payment?.status === 'waiting' ? secondsUntil(payment.requestExpiresAt, now, offset) : 0;
  const returnSecondsLeft = paidAt ? RETURN_SECONDS - (now - paidAt) / 1000 : RETURN_SECONDS;
  const method = tab ?? payment?.method ?? 'card';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [paymentId, isOpen]);

  const timedOut = isOpen && (pageSecondsLeft <= 0 || (payment.status === 'waiting' && requestSecondsLeft <= 0));
  useEffect(() => {
    if (timedOut) refresh();
  }, [timedOut, refresh]);

  useEffect(() => {
    if (payment?.status !== 'waiting') return undefined;
    const timer = setInterval(refresh, 4000);
    return () => clearInterval(timer);
  }, [payment?.status, refresh]);

  useEffect(() => {
    if (paidAt && returnSecondsLeft <= 0) navigate(data.returnUrl, { replace: true });
  }, [paidAt, returnSecondsLeft, navigate, data?.returnUrl]);

  const run = async (action, delay = STEP_DELAY_MS) => {
    setBusy(true);
    setError('');
    setFieldErrors({});
    const pause = wait(delay);
    try {
      const next = await action();
      const receivedAt = Date.now();
      await pause;
      show(next, receivedAt);
      return next;
    } catch (problem) {
      await pause;
      if (problem.status === 400 && Object.keys(problem.fields ?? {}).length) setFieldErrors(problem.fields);
      else if (problem.status !== 402 && problem.status !== 409) setError(problem.message);
      if (problem.status === 402 || problem.status === 409) await refresh();
      return null;
    } finally {
      setBusy(false);
    }
  };

  const clearFieldError = (field) => {
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const returnToStore = async () => {
    if (isOpen) await run(() => paymentService.cancelPayment(paymentId), 0);
    navigate(`${data.returnUrl}&payment=cancelled`, { replace: true });
  };

  if (!data) {
    if (!loadError) {
      return (
        <PageFrame title={GATEWAY_NAME} wide={false}>
          <div className="flex justify-center py-24" role="status" aria-label="Loading the payment">
            <LoaderCircle className="h-7 w-7 animate-spin text-muted" />
          </div>
        </PageFrame>
      );
    }
    return (
      <PageFrame title={GATEWAY_NAME} wide={false}>
        <div className="rounded-lg border border-line bg-card p-6 sm:p-8">
          <ResultScreen icon={SearchX} tone="muted" title={loadError.status === 404 ? 'Payment not found' : 'We couldn’t load this payment'}>
            <p>{loadError.message}</p>
            {loadError.status !== 404 && (
              <button
                type="button"
                onClick={refresh}
                className="mt-5 h-11 rounded-md bg-ink px-6 text-[13.5px] font-semibold text-white hover:bg-olive"
              >
                Try again
              </button>
            )}
            <Link to="/" className="mt-4 block text-[13px] font-medium text-ink underline underline-offset-4 hover:text-olive">
              Go to {BRAND.name}
            </Link>
          </ResultScreen>
        </div>
      </PageFrame>
    );
  }

  const pageTitle = `Pay ${formatPrice(payment.amount)} | ${GATEWAY_NAME}`;

  if (!isOpen) {
    const ended = {
      paid: { icon: CircleCheck, tone: 'olive', title: 'Payment successful' },
      cancelled: { icon: Ban, tone: 'muted', title: 'Payment cancelled' },
      expired: { icon: Clock, tone: 'gold', title: 'This payment page has expired' },
      failed: { icon: XCircle, tone: 'gold', title: 'Payment failed' },
    }[payment.status] ?? { icon: Ban, tone: 'muted', title: 'Payment closed' };

    return (
      <PageFrame title={pageTitle} wide={false}>
        <div className="rounded-lg border border-line bg-card p-6 sm:p-8">
          <ResultScreen icon={ended.icon} tone={ended.tone} title={ended.title}>
            {payment.status === 'paid' ? (
              <>
                <p>
                  <span className="font-semibold text-ink">{formatPrice(payment.amount)}</span> paid to {BRAND.name} for order #
                  {payment.orderId}.
                </p>
                <dl className="mx-auto mt-5 max-w-sm space-y-2 rounded-md bg-page p-4 text-left text-[13px]">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Transaction ID</dt>
                    <dd className="font-mono text-ink">{payment.transactionId}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Paid with</dt>
                    <dd className="text-right text-ink">{paidWith(payment)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Date</dt>
                    <dd className="text-right text-ink">{formatOrderDateTime(payment.paidAt)}</dd>
                  </div>
                </dl>
                {paidAt && (
                  <p className="mt-4 text-[13px]" role="status">
                    Taking you back to {BRAND.name} in {Math.max(0, Math.ceil(returnSecondsLeft))}…
                  </p>
                )}
              </>
            ) : (
              <p>
                {payment.status === 'expired' &&
                  'For your security, payment pages close after 30 minutes. Your order is saved — start a new payment from your order page.'}
                {payment.status === 'cancelled' && 'No money was taken. Your order is saved — you can pay for it from your order page.'}
                {payment.status === 'failed' &&
                  'The payment didn’t go through after several tries, so this page was closed. No money was taken — start a new payment from your order page.'}
              </p>
            )}
            <Link
              to={data.returnUrl}
              replace
              className="mt-6 inline-flex h-12 items-center justify-center rounded-md bg-ink px-7 text-[14px] font-semibold text-white hover:bg-olive"
            >
              {payment.status === 'paid' ? `Return to ${BRAND.name} now` : `Return to ${BRAND.name}`}
            </Link>
          </ResultScreen>
        </div>
      </PageFrame>
    );
  }

  const step = payment.status;
  const shownError = error || (step === 'open' && payment.method === method ? payment.lastError : '');

  return (
    <PageFrame title={pageTitle}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
        <div className="space-y-6">
          <OrderSummary data={data} secondsLeft={pageSecondsLeft} />
          <div className="hidden lg:block">
            <TestModePanel onUseCard={step === 'open' && method === 'card' ? (card) => setPickedCard({ ...card }) : null} />
          </div>
        </div>

        <div className="space-y-6">
          <section aria-label="Payment" className="space-y-5 rounded-lg border border-line bg-card p-5 sm:p-6">
            {step === 'open' && (
              <>
                <h1 className="font-serif text-[26px] leading-tight text-ink">How would you like to pay?</h1>
                <MethodTabs
                  value={method}
                  disabled={busy}
                  onChange={(next) => {
                    setTab(next);
                    setError('');
                    setFieldErrors({});
                  }}
                />
              </>
            )}

            <PaymentError message={shownError} />
            {step === 'open' && payment.attemptsLeft < 5 && payment.attemptsLeft > 0 && (
              <p className="text-[12px] text-muted">
                {payment.attemptsLeft} attempt{payment.attemptsLeft === 1 ? '' : 's'} left on this page.
              </p>
            )}

            {step === 'open' && method === 'card' && (
              <CardForm
                amount={payment.amount}
                card={pickedCard}
                defaultName={data.order?.customerName ?? ''}
                busy={busy}
                serverErrors={fieldErrors}
                onEdit={clearFieldError}
                onSubmit={(card) => run(() => paymentService.payWithCard(paymentId, card))}
              />
            )}
            {step === 'open' && WALLET_METHODS.includes(method) && (
              <WalletForm
                key={method}
                method={method}
                amount={payment.amount}
                suggestion={(payment.method === method && payment.walletNumber) || data.order?.walletSuggestion || ''}
                busy={busy}
                serverErrors={fieldErrors}
                onEdit={clearFieldError}
                onSubmit={(details) => run(() => paymentService.requestWalletPayment(paymentId, details))}
              />
            )}
            {step === 'authenticating' && (
              <CardCodeStep
                amount={payment.amount}
                card={payment.card}
                phoneEnding={data.order?.phoneEnding}
                busy={busy}
                error={fieldErrors.code}
                onEdit={clearFieldError}
                onSubmit={(code) => run(() => paymentService.verifyCardCode(paymentId, code))}
                onBack={() => {
                  setPickedCard(null);
                  run(() => paymentService.restartPayment(paymentId), 0);
                }}
              />
            )}
            {step === 'waiting' && (
              <WalletWaitingStep
                payment={payment}
                secondsLeft={requestSecondsLeft}
                busy={busy}
                onApprove={() => run(() => paymentService.approveWalletPayment(paymentId))}
                onDecline={() => run(() => paymentService.declineWalletPayment(paymentId), 500)}
                onBack={() => run(() => paymentService.restartPayment(paymentId), 0)}
              />
            )}

            <div className="border-t border-line pt-4">
              <button
                type="button"
                onClick={returnToStore}
                disabled={busy}
                className="flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" />
                Cancel and return to {BRAND.name}
              </button>
            </div>
          </section>

          <div className="lg:hidden">
            <TestModePanel onUseCard={step === 'open' && method === 'card' ? (card) => setPickedCard({ ...card }) : null} />
          </div>
        </div>
      </div>
    </PageFrame>
  );
}