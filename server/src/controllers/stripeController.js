/**
 * Stripe Checkout (hosted page, test mode) for card payments.
 *
 *   POST /api/orders/:id/stripe-checkout   { key }  → { url, sessionId }  (customer is sent to Stripe)
 *   POST /api/stripe/webhook                        ← Stripe calls this (raw body, see app.js)
 *
 * The order becomes "paid" ONLY from the webhook — never from the success page.
 */
import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { stripe } from '../config/stripe.js';
import { queueEmail } from '../emails/mailer.js';
import { newOrderAlertEmail, orderConfirmationEmail } from '../emails/templates.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { canOpenOrder, normalizeOrderNumber } from '../utils/orderAccess.js';
import { closeOpenSessions } from './paymentController.js';
import {
  recordOrderPaymentAccounting,
} from '../services/accountingService.js';

// The shop shows every price in US dollars (src/utils/format.js), so Stripe must charge in dollars too.
const CURRENCY = 'usd';
const MIN_AMOUNT_CENTS = 50; // Stripe refuses charges below $0.50

const toCents = (amount) => Math.round(amount * 100);
const addEvent = (text) => ({ at: new Date(), text });

/* ------------------------------------------------------------- Create session */

/** POST /api/orders/:id/stripe-checkout — opens a Stripe Checkout page for an unpaid card order. */
export async function createStripeCheckout(req, res) {
  const order = await Order.findOne({ id: normalizeOrderNumber(req.params.id) }).select('+accessKey');
  if (!(await canOpenOrder(req, order, req.body.key))) throw new ApiError(404, 'Order not found.');
  if (order.status !== 'pending_payment' || order.paymentStatus !== 'unpaid' || order.payment.id !== 'card') {
    throw new ApiError(409, 'This order does not need payment.');
  }

  const amount = toCents(order.totals.total);
  if (!Number.isSafeInteger(amount) || amount < MIN_AMOUNT_CENTS) throw new ApiError(400, 'Invalid payment amount.');

  // Expire any older Stripe page for this order first, so the customer can never pay twice.
  const older = await Payment.find({ orderId: order.id, status: 'open', stripeSessionId: { $ne: null } });
  await Promise.all(older.map((payment) => stripe.checkout.sessions.expire(payment.stripeSessionId).catch(() => null)));
  await closeOpenSessions(order.id, 'Closed: a new Stripe checkout was opened');

  const returnUrl = `${env.siteUrl}/order/${order.id}?key=${encodeURIComponent(order.accessKey)}`;
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    // payment_method_types: ['card'],
    allowed_payment_method_types: ['card'],
    customer_email: order.contact.email,
    client_reference_id: order.id,
    // One line with the total the SERVER calculated (items, coupon and delivery are already included).
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: CURRENCY,
          unit_amount: amount,
          product_data: { name: `LUXORA Order ${order.id}` },
        },
      },
    ],
    metadata: { orderId: order.id },
    payment_intent_data: { metadata: { orderId: order.id } },
    success_url: `${returnUrl}&stripe=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${returnUrl}&stripe=cancelled`,
  });

  await Payment.create({
    id: `pay_${randomBytes(12).toString('hex')}`,
    orderId: order.id,
    method: 'card',
    amount: order.totals.total,
    currency: CURRENCY.toUpperCase(),
    stripeSessionId: session.id,
    expiresAt: new Date(session.expires_at * 1000),
    events: [addEvent('Stripe Checkout opened')],
  });

  res.status(201).json({ url: session.url, sessionId: session.id });
}

/* -------------------------------------------------------------------- Webhook */

/** The payment really arrived: mark the order paid (once), then send the emails. */
async function handlePaid(session) {
  const orderId = session.metadata?.orderId ?? session.client_reference_id;
  const order = orderId ? await Order.findOne({ id: orderId }) : null;
  if (!order) {
    console.error(`⚠️  Stripe: paid session ${session.id} has no matching order (${orderId}).`);
    return;
  }

  // Never trust a payment that doesn't match what the server priced.
  if (session.amount_total !== toCents(order.totals.total) || session.currency !== CURRENCY) {
    console.error(`⚠️  Stripe: amount mismatch for ${order.id} (got ${session.amount_total} ${session.currency}). Check it in the Stripe dashboard.`);
    return;
  }

  const now = new Date();
  const transactionId = session.payment_intent;

  if (
    typeof transactionId !== 'string' ||
    !transactionId.startsWith('pi_')
  ) {
    console.error(`Stripe: Invalid Payment Intent for session ${session.id}`);
    return;
  }

  const paidOrder = await Order.findOneAndUpdate(
    // Only one webhook can win, even when Stripe sends the same event twice.
    { id: order.id, status: 'pending_payment', paymentStatus: 'unpaid' },
    {
      $set: {
        payment: { id: 'card', label: 'Debit / Credit Card', cardBrand: null, cardLast4: null, walletNumber: null, transactionId, paidAt: now },
        paymentStatus: 'paid',
        status: 'processing',
        updatedAt: now,
      },
      $push: { history: { status: 'processing', at: now, note: `Paid online — Stripe ${transactionId}` } },
    },
    { new: true },
  ).select('+accessKey');

  await Payment.updateOne(
    { stripeSessionId: session.id },
    { $set: { status: 'paid', transactionId, paidAt: now, lastError: '' }, $push: { events: addEvent(`Paid — ${transactionId}`) } },
  );

  // Record Stripe payment in accounting (idempotent by Payment Intent ID).
  await recordOrderPaymentAccounting({
    paymentId: transactionId,
    orderId: order.id,
    amount: session.amount_total / 100,
    currency: session.currency.toUpperCase(),
    date: now,
    createdBy: null,
  });

  if (!paidOrder) {
    // Already paid (Stripe retried the event) — or cancelled by the store before the money arrived.
    if (order.status === 'cancelled') console.error(`⚠️  Stripe: ${order.id} was PAID but the order is cancelled. Refund it: ${transactionId}`);
    return;
  }
  queueEmail(orderConfirmationEmail(paidOrder, paidOrder.accessKey));
  if (env.email.notify) queueEmail(newOrderAlertEmail(paidOrder));
}

/** The payment page ended without a payment. The order stays "waiting for payment" so the customer can try again. */
async function handleNotPaid(session, status, reason) {
  await Payment.updateOne(
    { stripeSessionId: session.id, status: 'open' },
    { $set: { status, lastError: reason }, $push: { events: addEvent(reason) } },
  );
}

/** POST /api/stripe/webhook — must receive the RAW body (mounted before express.json in app.js). */
export async function stripeWebhook(req, res) {
  if (!env.stripe.webhookSecret) {
    console.error('⚠️  STRIPE_WEBHOOK_SECRET is empty. Run `stripe listen`, put the whsec_… value in server/.env and restart.');
    return res.status(500).send('Webhook is not set up');
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], env.stripe.webhookSecret);
  } catch (error) {
    console.error(`⚠️  Stripe webhook rejected: ${error.message}`);
    return res.status(400).send('Invalid signature');
  }

  const session = event.data.object;
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      // "completed" can also arrive before the money does (bank payments): wait for "paid".
      if (session.payment_status === 'paid') await handlePaid(session);
      break;
    case 'checkout.session.async_payment_failed':
      await handleNotPaid(session, 'failed', 'Payment failed at the bank');
      break;
    case 'checkout.session.expired':
      await handleNotPaid(session, 'expired', 'Stripe payment page expired');
      break;
    default:
      break; // other events are ignored
  }
  return res.json({ received: true });
}

/* --------------------------------------------------------------------- Refund */

/**
 * Sends the money back through Stripe (called when the admin marks a paid card order "refunded").
 * Returns false for orders that weren't paid through Stripe (e.g. Cash on Delivery).
 */
export async function refundStripePayment(order) {
  const paymentIntent = order.payment?.transactionId;
  if (!paymentIntent?.startsWith('pi_')) return false;
  await stripe.refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `refund-${order.id}` });
  return true;
}

/* ------------------------------------------------------------------ Verify session */

/**
 * Verifies the Checkout Session on the server side after a successful Stripe return.
 * Marks the order as paid if the session is valid and payment is confirmed.
 */
export async function verifyStripeCheckout(req, res) {
  const order = await Order.findOne({ id: normalizeOrderNumber(req.params.id) }).select('+accessKey');
  if (!(await canOpenOrder(req, order, req.body.key))) throw new ApiError(404, 'Order not found.');

  const sessionId = req.body.sessionId?.trim();
  if (!sessionId?.startsWith('cs_')) throw new ApiError(400, 'Invalid Stripe Checkout session.');

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.status === 'complete' && session.payment_status === 'paid') {
    // The user landed here from Stripe with a paid session: mark the order as paid.
    await handlePaid(session);
    return res.redirect(`${env.siteUrl}/order/${order.id}?key=${encodeURIComponent(order.accessKey)}`);
  }

  // Payment not received yet, or other issue: show an error.
  return res.redirect(`${env.siteUrl}/order/${order.id}?key=${encodeURIComponent(order.accessKey)}&stripe=error`);
}
