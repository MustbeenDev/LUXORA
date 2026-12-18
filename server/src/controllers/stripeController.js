
/**
 * Stripe Checkout (hosted page, test mode) for card payments.
 *
 * POST /api/orders/:id/stripe-checkout
 * POST /api/stripe/webhook
 *
 * Stock is reserved when the order is created.
 * Stripe confirmation must never deduct stock again.
 */

import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { stripe } from '../config/stripe.js';
import { queueEmail } from '../emails/mailer.js';
import {
  newOrderAlertEmail,
  orderConfirmationEmail,
} from '../emails/templates.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import {
  canOpenOrder,
  normalizeOrderNumber,
} from '../utils/orderAccess.js';
import { closeOpenSessions } from './paymentController.js';
import {
  recordOrderPaymentAccounting,
} from '../services/accountingService.js';

// All shop prices are in USD.
const CURRENCY = 'usd';
const MIN_AMOUNT_CENTS = 50;

const toCents = (amount) => Math.round(Number(amount) * 100);
const addEvent = (text) => ({ at: new Date(), text });

/* -------------------------------------------------------------
   CREATE STRIPE CHECKOUT SESSION
------------------------------------------------------------- */

export async function createStripeCheckout(req, res) {
  const order = await Order.findOne({
    id: normalizeOrderNumber(req.params.id),
  }).select('+accessKey');

  if (!(await canOpenOrder(req, order, req.body.key))) {
    throw new ApiError(404, 'Order not found.');
  }

  if (
    order.status !== 'pending_payment' ||
    order.paymentStatus !== 'unpaid' ||
    order.payment.id !== 'card'
  ) {
    throw new ApiError(409, 'This order does not need payment.');
  }

  if (order.inventory?.status === 'restored') {
    throw new ApiError(
      409,
      'Inventory for this order has already been released. Please place a new order.',
    );
  }

  const amount = toCents(order.totals.total);

  if (
    !Number.isSafeInteger(amount) ||
    amount < MIN_AMOUNT_CENTS
  ) {
    throw new ApiError(400, 'Invalid payment amount.');
  }

  // Expire older checkout sessions to prevent duplicate payments.
  const older = await Payment.find({
    orderId: order.id,
    status: 'open',
    stripeSessionId: { $ne: null },
  });

  await Promise.all(
    older.map((payment) =>
      stripe.checkout.sessions
        .expire(payment.stripeSessionId)
        .catch(() => null),
    ),
  );

  await closeOpenSessions(
    order.id,
    'Closed: a new Stripe checkout was opened',
  );

  const returnUrl =
    `${env.siteUrl}/order/${order.id}?key=${encodeURIComponent(order.accessKey)}`;

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: order.contact.email,
    client_reference_id: order.id,

    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: CURRENCY,
          unit_amount: amount,
          product_data: {
            name: `LUXORA Order ${order.id}`,
          },
        },
      },
    ],

    metadata: {
      orderId: order.id,
    },

    payment_intent_data: {
      metadata: {
        orderId: order.id,
      },
    },

    success_url:
      `${returnUrl}&stripe=success&session_id={CHECKOUT_SESSION_ID}`,

    cancel_url:
      `${returnUrl}&stripe=cancelled`,
  });

  try {
    await Payment.create({
      id: `pay_${randomBytes(12).toString('hex')}`,
      orderId: order.id,
      method: 'card',
      amount: order.totals.total,
      currency: CURRENCY.toUpperCase(),
      stripeSessionId: session.id,
      expiresAt: new Date(session.expires_at * 1000),
      events: [
        addEvent('Stripe Checkout opened'),
      ],
    });
  } catch (error) {
    await stripe.checkout.sessions
      .expire(session.id)
      .catch(() => null);

    throw error;
  }

  res.status(201).json({
    url: session.url,
    sessionId: session.id,
  });
}

/* -------------------------------------------------------------
   UPDATE SELLER SUBORDERS
------------------------------------------------------------- */

function markSellerOrdersPaid(sellerOrders, transactionId, now) {
  if (!Array.isArray(sellerOrders) || !sellerOrders.length) {
    return [];
  }

  return sellerOrders.map((sellerOrder) => {
    const sellerTotal = Number(
      sellerOrder.totals?.total || 0,
    );

    const existing = sellerOrder.toObject
      ? sellerOrder.toObject()
      : sellerOrder;

    return {
      ...existing,
      status: 'processing',
      paymentStatus: 'paid',
      amountPaid: sellerTotal,
      balanceDue: 0,
      history: [
        ...(sellerOrder.history || []),
        {
          status: 'processing',
          at: now,
          note: `Customer payment received — Stripe ${transactionId}`,
        },
      ],
    };
  });
}

/* -------------------------------------------------------------
   STRIPE PAYMENT SUCCESS
------------------------------------------------------------- */

async function refundLatePayment(session, order) {
  const transactionId = session.payment_intent;

  if (
    typeof transactionId !== 'string' ||
    !transactionId.startsWith('pi_')
  ) {
    console.error(
      `Stripe: Cannot refund late payment for ${order.id}; invalid Payment Intent.`,
    );
    return;
  }

  try {
    await stripe.refunds.create(
      {
        payment_intent: transactionId,
      },
      {
        idempotencyKey: `late-payment-refund-${order.id}`,
      },
    );

    await Payment.updateOne(
      { stripeSessionId: session.id },
      {
        $set: {
          status: 'refunded',
          transactionId,
          refundedAt: new Date(),
        },
        $push: {
          events: addEvent(
            'Automatically refunded because the order was cancelled or inventory was released.',
          ),
        },
      },
    );
  } catch (error) {
    console.error(
      `Stripe: Automatic refund failed for ${order.id}: ${error.message}`,
    );
  }
}

/**
 * Marks the parent order and seller suborders as paid.
 * Does not deduct stock; stock was reserved at order creation.
 */
async function handlePaid(session) {
  const orderId =
    session.metadata?.orderId ??
    session.client_reference_id;

  const order = orderId
    ? await Order.findOne({ id: orderId })
    : null;

  if (!order) {
    console.error(
      `Stripe: paid session ${session.id} has no matching order (${orderId}).`,
    );
    return;
  }

  if (
    session.amount_total !== toCents(order.totals.total) ||
    session.currency !== CURRENCY
  ) {
    console.error(
      `Stripe: amount mismatch for ${order.id}. Check the Stripe dashboard.`,
    );
    return;
  }

  const transactionId = session.payment_intent;

  if (
    typeof transactionId !== 'string' ||
    !transactionId.startsWith('pi_')
  ) {
    console.error(
      `Stripe: Invalid Payment Intent for session ${session.id}`,
    );
    return;
  }

  // Never complete a cancelled order or one whose stock was released.
  if (
    order.status === 'cancelled' ||
    order.inventory?.status === 'restored'
  ) {
    await refundLatePayment(session, order);
    return;
  }

  // Already paid: this is a duplicate webhook or verification request.
  if (order.paymentStatus === 'paid') {
    await Payment.updateOne(
      { stripeSessionId: session.id },
      {
        $set: {
          status: 'paid',
          transactionId,
          paidAt: order.payment?.paidAt || new Date(),
        },
      },
    );
    return;
  }

  if (
    order.status !== 'pending_payment' ||
    order.paymentStatus !== 'unpaid'
  ) {
    console.error(
      `Stripe: Order ${order.id} is not eligible for payment confirmation.`,
    );
    return;
  }

  const now = new Date();

  const updatedSellerOrders = markSellerOrdersPaid(
    order.sellerOrders,
    transactionId,
    now,
  );

  // Atomic parent order update: only one webhook can win.
  const paidOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      status: 'pending_payment',
      paymentStatus: 'unpaid',
      'inventory.status': { $ne: 'restored' },
    },
    {
      $set: {
        payment: {
          id: 'card',
          label: 'Debit / Credit Card',
          cardBrand: null,
          cardLast4: null,
          walletNumber: null,
          transactionId,
          paidAt: now,
        },
        paymentStatus: 'paid',
        status: 'processing',
        sellerOrders: updatedSellerOrders,
        updatedAt: now,
      },
      $push: {
        history: {
          status: 'processing',
          at: now,
          note: `Paid online — Stripe ${transactionId}`,
        },
      },
    },
    { new: true },
  ).select('+accessKey');

  await Payment.updateOne(
    { stripeSessionId: session.id },
    {
      $set: {
        status: 'paid',
        transactionId,
        paidAt: now,
        lastError: '',
      },
      $push: {
        events: addEvent(`Paid — ${transactionId}`),
      },
    },
  );

  if (!paidOrder) {
    // Re-read to detect a cancellation that raced with payment confirmation.
    const latestOrder = await Order.findById(order._id);

    if (
      latestOrder?.status === 'cancelled' ||
      latestOrder?.inventory?.status === 'restored'
    ) {
      await refundLatePayment(session, latestOrder);
    }

    return;
  }

  await recordOrderPaymentAccounting({
    paymentId: transactionId,
    orderId: order.id,
    amount: session.amount_total / 100,
    currency: session.currency.toUpperCase(),
    date: now,
    createdBy: null,
  });

  queueEmail(
    orderConfirmationEmail(
      paidOrder,
      paidOrder.accessKey,
    ),
  );

  if (env.email.notify) {
    queueEmail(newOrderAlertEmail(paidOrder));
  }
}

/* -------------------------------------------------------------
   PAYMENT FAILED / EXPIRED
------------------------------------------------------------- */

/**
 * Failed or expired Checkout sessions remain retryable.
 * Keep inventory reserved until the order is cancelled.
 */
async function handleNotPaid(session, status, reason) {
  const result = await Payment.updateOne(
    {
      stripeSessionId: session.id,
      status: 'open',
    },
    {
      $set: {
        status,
        lastError: reason,
      },
      $push: {
        events: addEvent(reason),
      },
    },
  );

  if (result.modifiedCount) {
    console.info(
      `Stripe: ${session.id} ${status}; inventory remains reserved for retry.`,
    );
  }
}

/* -------------------------------------------------------------
   STRIPE WEBHOOK
------------------------------------------------------------- */

/**
 * POST /api/stripe/webhook
 * Must receive RAW body before express.json().
 */
export async function stripeWebhook(req, res) {
  if (!env.stripe.webhookSecret) {
    console.error(
      'STRIPE_WEBHOOK_SECRET is empty. Configure the webhook secret and restart.',
    );

    return res.status(500).send('Webhook is not set up');
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      env.stripe.webhookSecret,
    );
  } catch (error) {
    console.error(
      `Stripe webhook rejected: ${error.message}`,
    );

    return res.status(400).send('Invalid signature');
  }

  const session = event.data.object;

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      if (session.payment_status === 'paid') {
        await handlePaid(session);
      }
      break;

    case 'checkout.session.async_payment_failed':
      await handleNotPaid(
        session,
        'failed',
        'Payment failed at the bank',
      );
      break;

    case 'checkout.session.expired':
      await handleNotPaid(
        session,
        'expired',
        'Stripe payment page expired',
      );
      break;

    default:
      break;
  }

  return res.json({
    received: true,
  });
}

/* -------------------------------------------------------------
   STRIPE REFUND
------------------------------------------------------------- */

export async function refundStripePayment(order) {
  const paymentIntent = order.payment?.transactionId;

  if (!paymentIntent?.startsWith('pi_')) {
    return false;
  }

  await stripe.refunds.create(
    {
      payment_intent: paymentIntent,
    },
    {
      idempotencyKey: `refund-${order.id}`,
    },
  );

  return true;
}

/* -------------------------------------------------------------
   VERIFY CHECKOUT SESSION
------------------------------------------------------------- */

export async function verifyStripeCheckout(req, res) {
  const order = await Order.findOne({
    id: normalizeOrderNumber(req.params.id),
  }).select('+accessKey');

  if (!(await canOpenOrder(req, order, req.body.key))) {
    throw new ApiError(404, 'Order not found.');
  }

  const sessionId = req.body.sessionId?.trim();

  if (!sessionId?.startsWith('cs_')) {
    throw new ApiError(
      400,
      'Invalid Stripe Checkout session.',
    );
  }

  const session =
    await stripe.checkout.sessions.retrieve(sessionId);

  const sessionOrderId =
    session.metadata?.orderId ??
    session.client_reference_id;

  if (sessionOrderId !== order.id) {
    throw new ApiError(
      400,
      'Stripe session does not belong to this order.',
    );
  }

  if (
    session.status === 'complete' &&
    session.payment_status === 'paid'
  ) {
    await handlePaid(session);

    const latestOrder = await Order.findOne({
      id: order.id,
    });

    if (
      latestOrder?.status === 'cancelled' ||
      latestOrder?.inventory?.status === 'restored'
    ) {
      return res.redirect(
        `${env.siteUrl}/order/${order.id}?key=${encodeURIComponent(order.accessKey)}&stripe=refunded`,
      );
    }

    return res.redirect(
      `${env.siteUrl}/order/${order.id}?key=${encodeURIComponent(order.accessKey)}`,
    );
  }

  return res.redirect(
    `${env.siteUrl}/order/${order.id}?key=${encodeURIComponent(order.accessKey)}&stripe=error`,
  );
}
