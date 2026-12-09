import { randomBytes, randomInt } from 'node:crypto';
import { env } from '../config/env.js';
import { COUNTRIES, ORDER_STATUSES, PAYMENT_METHODS } from '../data/storeOptions.js';
import { emailsEnabled, queueEmail } from '../emails/mailer.js';
import { newOrderAlertEmail, orderConfirmationEmail, orderUpdateEmail } from '../emails/templates.js';
import { getSessionUser } from '../middleware/auth.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { canOpenOrder, normalizeOrderNumber } from '../utils/orderAccess.js';
import { getDeliveryRates, getEtaWindow, priceOrder } from '../utils/pricing.js';
import { createSampleOrders } from '../utils/sampleOrders.js';
import { assertValid, isEmail, normalizeEmail, text } from '../utils/validate.js';
import { closeOpenSessions } from './paymentController.js';
import { refundStripePayment } from './stripeController.js';
import {
  recordCodCollectionAccounting,
  recordOrderSalesAccounting,
  recordOrderCogsAccounting,
  recordCustomerRefundAccounting,
  recordPartialOrderPaymentAccounting,
} from '../services/accountingService.js';

const digitsOnly = (value) => value.replace(/\D/g, '');
// Payment methods the shop accepts right now: cards (paid on Stripe) and Cash on Delivery.
const ACCEPTED_PAYMENT_IDS = ['card', 'cod'];
const NOT_FOUND = 'We couldn’t find an order with these details.';

async function newOrderNumber() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const id = `LX-${randomInt(1000000, 10000000)}`;
    if (!(await Order.exists({ id }))) return id;
  }
  throw new Error('Could not create a free order number.');
}

/** Checks the checkout form (same rules as src/utils/checkout.js). Field names match the form. */
function checkCheckout(body) {
  const contact = { email: normalizeEmail(body.contact?.email), phone: text(body.contact?.phone) };
  const raw = body.shippingAddress ?? {};
  const address = Object.fromEntries(
    ['firstName', 'lastName', 'address', 'apartment', 'city', 'province', 'postalCode', 'country'].map((field) => [field, text(raw[field])]),
  );
  const payment = body.payment ?? {};
  const paymentMethod = PAYMENT_METHODS.find((method) => method.id === payment.id && ACCEPTED_PAYMENT_IDS.includes(method.id));
  const notes = text(body.notes);

  const errors = {};
  if (!contact.email) errors.email = 'Please enter your email address.';
  else if (!isEmail(contact.email)) errors.email = 'Please enter a valid email address.';
  const phoneDigits = digitsOnly(contact.phone).length;
  if (!phoneDigits) errors.phone = 'Please enter your phone number.';
  else if (phoneDigits < 10 || phoneDigits > 15) errors.phone = 'Please enter a valid phone number.';

  const required = (field, message) => {
    if (!address[field]) errors[field] = message;
  };
  required('firstName', 'Please enter your first name.');
  required('lastName', 'Please enter your last name.');
  required('address', 'Please enter your street address.');
  required('city', 'Please enter your city.');
  required('province', 'Please enter your province.');
  if (!COUNTRIES[address.country]) errors.country = 'Please select your country.';
  if (address.postalCode && !/^[A-Za-z0-9 -]{3,10}$/.test(address.postalCode)) errors.postalCode = 'Please enter a valid postal code.';
  const limits = { firstName: 50, lastName: 50, address: 120, apartment: 60, city: 60, province: 60 };
  Object.entries(limits).forEach(([field, max]) => {
    if (!errors[field] && address[field].length > max) errors[field] = `Please use ${max} characters or fewer.`;
  });
  if (notes.length > 500) errors.notes = 'Please keep the note under 500 characters.';

  // Card details are entered later, on Stripe's own page — never here.
  const savedPayment = { id: paymentMethod?.id, label: paymentMethod?.label, cardBrand: null, cardLast4: null, walletNumber: null };
  if (!paymentMethod) errors.payment = 'Please choose a payment method.';

  assertValid(errors);
  address.country = COUNTRIES[address.country];
  return { contact, address, payment: savedPayment, notes };
}

/* ------------------------------------------------------------------ Shop */

/**
 * POST /api/orders — places an order (guests and signed-in customers).
 * The server prices it again; if the total isn't what the customer saw, nothing is saved (409).
 * Card orders wait for payment: the website then calls POST /api/orders/:id/stripe-checkout and sends the
 * customer to Stripe. Cash on Delivery orders are confirmed at once.
 */
export async function createOrder(req, res) {
  const { contact, address, payment, notes } = checkCheckout(req.body);
  const { items, delivery, totals } = await priceOrder({
    lines: req.body.items,
    couponCode: req.body.couponCode,
    deliveryId: req.body.delivery,
  });

  const expectedTotal = Number(req.body.expectedTotal);
  if (Number.isFinite(expectedTotal) && Math.abs(expectedTotal - totals.total) > 0.004) {
    const message = 'Some prices changed while you were checking out. Please check the new total and place your order again.';
    throw new ApiError(409, message, { total: message });
  }

  const user = await getSessionUser(req);
  const payOnline = payment.id === 'card'; // card orders wait for the Stripe payment
  const accessKey = randomBytes(24).toString('hex');
  const order = await Order.create({
    id: await newOrderNumber(),
    accessKey,
    userId: user?._id ?? null,
    contact,
    shippingAddress: address,
    notes,
    delivery: { id: delivery.id, label: delivery.label, eta: getEtaWindow(delivery.days), cost: totals.shipping },
    payment,
    items,
    totals,
    // Card orders become Processing once Stripe confirms the payment (see stripeController.js).
    status: payOnline ? 'pending_payment' : 'processing',
    paymentStatus: 'unpaid',
    amountPaid: 0,
    balanceDue: totals.total,
    history: [],
  });

  res.status(201).json({ order: order.toPublic(), accessKey, payment: null });
  // Card orders: the emails go out when Stripe confirms the payment (see stripeController.js).
  if (!payOnline) {
    queueEmail(orderConfirmationEmail(order, accessKey));
    if (env.email.notify) queueEmail(newOrderAlertEmail(order));
  }
}

/**
 * GET /api/orders/:id?key=… — the order page. Allowed for the browser that placed it (its key),
 * the signed-in customer who placed it, and admins. Everyone else gets "not found".
 */
export async function getOrder(req, res) {
  const order = await Order.findOne({ id: normalizeOrderNumber(req.params.id) }).select('+accessKey');
  if (!(await canOpenOrder(req, order, req.query.key))) throw new ApiError(404, 'Order not found.');
  res.json({ order: order.toPublic() });
}

/** POST /api/orders/track — { orderNumber, contact } where contact is the email or phone used at checkout. */
export async function trackOrder(req, res) {
  const id = normalizeOrderNumber(req.body.orderNumber);
  const contact = text(req.body.contact).toLowerCase();
  const order = /^LX-\d{4,}$/.test(id) && contact ? await Order.findOne({ id }) : null;

  const lastDigits = (value) => digitsOnly(value).slice(-10);
  const matches =
    order &&
    (contact.includes('@')
      ? order.contact.email.toLowerCase() === contact
      : lastDigits(contact).length >= 7 && lastDigits(order.contact.phone) === lastDigits(contact));
  if (!matches) throw new ApiError(404, NOT_FOUND);
  res.json({ order: order.toPublic() });
}

/** GET /api/account/orders — orders placed while signed in to this account, newest first. */
export async function listMyOrders(req, res) {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders: orders.map((order) => order.toPublic()) });
}

/* ----------------------------------------------------------------- Admin */

/** GET /api/admin/orders — every order, newest first. */
export async function listOrders(_req, res) {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json({ orders });
}

// New statuses the customer is emailed about (see orderUpdateEmail in emails/templates.js).
const EMAILED_STATUSES = ['shipped', 'out_for_delivery', 'delivered', 'cancelled'];

/**
 * PATCH /api/admin/orders/:id
 *   { status, note }          → new status + a history entry (delivered Cash on Delivery = paid)
 *   { paymentStatus: 'paid' } → payment received (orders waiting for payment move to Processing)
 *   { paymentStatus: 'refunded' }
 * The customer gets an email about shipping, delivery, cancellation, payment and refunds,
 * unless `notify: false` is sent. Answers { order, email: 'sent' | 'not-set-up' | null }.
 */
export async function updateOrder(req, res) {
  const order = await Order.findOne({ id: normalizeOrderNumber(req.params.id) }).select('+accessKey');
  if (!order) throw new ApiError(404, 'Order not found.');
  const { status, paymentStatus, paymentAmount, paymentMethod } = req.body;
  const wasWaitingForPayment = order.status === 'pending_payment';
  const wasUnpaid = order.paymentStatus === 'unpaid';
  let emailKind = null;
  const now = new Date();
  const addHistory = (nextStatus, note) => {
    order.history.push({ status: nextStatus, at: now, note: text(note).slice(0, 300) });
    order.status = nextStatus;
  };

  if (status !== undefined) {
    if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, 'Please choose a valid status.');
    if (status === order.status) throw new ApiError(400, 'The order already has this status.');
    addHistory(status, req.body.note);
    if (status === 'delivered' && order.payment.id === 'cod') {
      const hasPaymentTracking =
        Number(order.amountPaid || 0) > 0 ||
        Number(order.balanceDue || 0) > 0;

      const outstanding = hasPaymentTracking
        ? Number(order.balanceDue || 0)
        : order.paymentStatus === 'paid'
          ? 0
          : Number(order.totals?.total || 0);

      if (outstanding > 0.001) {
        throw new ApiError(
          400,
          'Collect the remaining payment before delivery.'
        );
      }

      order.paymentStatus = 'paid';
    }
    if (EMAILED_STATUSES.includes(status)) emailKind = status;
  } else if (paymentAmount !== undefined) {
    if (order.status === 'cancelled' || order.paymentStatus === 'refunded') {
      throw new ApiError(400, 'This order cannot receive payments.');
    }

    const amount = Number(paymentAmount);
    const balance = Math.max(
      0,
      Number(order.totals.total) - Number(order.amountPaid || 0)
    );

    if (!Number.isFinite(amount) || amount <= 0 || amount > balance + 0.001) {
      throw new ApiError(400, 'Invalid payment amount.');
    }

    const method = paymentMethod || (order.payment.id === 'cod' ? 'cash' : null);

    if (!['cash', 'bank', 'transfer'].includes(method)) {
      throw new ApiError(400, 'Choose a valid payment method.');
    }

    const paymentEntry = {
      amount,
      method,
      paidAt: now,
    };

    order.paymentEntries.push(paymentEntry);
    order.amountPaid = Number(order.amountPaid || 0) + amount;
    order.balanceDue = Math.max(0, Number(order.totals.total) - order.amountPaid);

    order.paymentStatus = order.balanceDue <= 0.001 ? 'paid' : 'partial';

    await recordPartialOrderPaymentAccounting({
      paymentId: paymentEntry._id.toString(),
      orderId: order.id,
      amount,
      paymentMethod: method,
      currency: 'USD',
      date: now,
      createdBy: req.user?._id || null,
    });

    if (order.paymentStatus === 'paid' && wasWaitingForPayment) {
      addHistory('processing', 'Payment received');
      emailKind = 'payment_received';
    }
  } else if (paymentStatus === 'paid') {
    if (order.paymentStatus !== 'unpaid') {
      throw new ApiError(400, 'This order isn’t waiting for payment.');
    }

    const amount = Number(order.totals.total || 0);
    const method =
      paymentMethod ||
      (order.payment.id === 'cod' ? 'cash' : 'bank');

    if (!['cash', 'bank', 'transfer'].includes(method)) {
      throw new ApiError(400, 'Invalid payment method.');
    }

    const paymentEntry = {
      amount,
      method,
      paidAt: now,
    };

    order.paymentEntries.push(paymentEntry);
    order.amountPaid = amount;
    order.balanceDue = 0;
    order.paymentStatus = 'paid';

    await recordPartialOrderPaymentAccounting({
      paymentId: paymentEntry._id.toString(),
      orderId: order.id,
      amount,
      paymentMethod: method,
      currency: 'USD',
      date: now,
      createdBy: req.user?._id || null,
    });

    if (wasWaitingForPayment) {
      addHistory('processing', 'Payment received');
      emailKind = 'payment_received';
    }
  } else if (paymentStatus === 'refunded') {
    if (order.paymentStatus !== 'paid') throw new ApiError(400, 'Only paid orders can be refunded.');
    await refundStripePayment(order); // card orders: the money goes back through Stripe
    await recordCustomerRefundAccounting({
      refundId: `${order._id}-refund`,
      orderId: order.id,
      amount: Number(order.totals?.total || 0),
      paymentMethod: order.payment?.id === 'card' ? 'stripe' : 'cash',
      currency: 'USD',
      date: new Date(),
      createdBy: req.user?._id || null,
    });
    order.paymentStatus = 'refunded';
    emailKind = 'refunded';
  } else {
    throw new ApiError(400, 'Nothing to change.');
  }

  order.updatedAt = now;
  await order.save();

  // Recognize sales revenue once an order is delivered and fully paid.
  if (
    order.status === 'delivered' &&
    order.paymentStatus === 'paid'
  ) {
    await recordOrderSalesAccounting({
      orderId: order.id,
      amount: order.totals.total,
      currency: 'USD',
      date: now,
      createdBy: req.user?._id || null,
    });

    const cogsAmount = order.items.reduce((total, item) => {
      return total + (
        Number(item.costPrice || 0) *
        Number(item.quantity || 0)
      );
    }, 0);

    if (cogsAmount > 0) {
      await recordOrderCogsAccounting({
        orderId: order._id.toString(),
        amount: cogsAmount,
        currency: 'USD',
        date: now,
        createdBy: req.user?._id || null,
      });
    }
  }

  // Automatically record COD collection when payment is received.
  if (
    order.payment.id === 'cod' &&
    order.paymentStatus === 'paid' &&
    wasUnpaid &&
    !order.paymentEntries?.length
  ) {
    await recordCodCollectionAccounting({
      collectionId: order.id,
      orderId: order.id,
      amount: order.totals.total,
      currency: 'USD',
      date: now,
      createdBy: req.user?._id || null,
    });
  }

  // Paid online: note the refund on the payment record.
  if (paymentStatus === 'refunded' && order.payment.transactionId) {
    await Payment.updateOne(
      { orderId: order.id, transactionId: order.payment.transactionId },
      { $set: { refundedAt: now }, $push: { events: { at: now, text: 'Refunded by the store' } } },
    );
  }
  // The order no longer waits for payment: close any payment page still open for it.
  if (wasWaitingForPayment && order.status !== 'pending_payment') {
    await closeOpenSessions(order.id, order.status === 'cancelled' ? 'Closed: the order was cancelled' : 'Closed: the store updated the order');
  }

  // Sample orders have made-up email addresses, so they never get emails.
  const notify = emailKind && req.body.notify !== false && !order.demo;
  if (notify) queueEmail(orderUpdateEmail(order, order.accessKey, emailKind));
  res.json({ order, email: notify ? (emailsEnabled() ? 'sent' : 'not-set-up') : null });
}

/** POST /api/admin/orders/samples — adds the sample orders (once) and returns them. */
export async function addSampleOrders(_req, res) {
  if (!(await Order.exists({ demo: true }))) {
    const [products, rates] = await Promise.all([Product.find().sort({ id: 1 }), getDeliveryRates()]);
    const samples = createSampleOrders(products, rates);
    // Skip any number a real order already uses.
    const taken = new Set((await Order.find({ id: { $in: samples.map((order) => order.id) } }, { id: 1 })).map((order) => order.id));
    await Order.insertMany(samples.filter((order) => !taken.has(order.id)));
  }
  const orders = await Order.find({ demo: true }).sort({ createdAt: -1 });
  res.status(201).json({ orders });
}

/** DELETE /api/admin/orders/samples */
export async function removeSampleOrders(_req, res) {
  await Order.deleteMany({ demo: true });
  res.status(204).end();
}