import { randomBytes, randomInt } from 'node:crypto';
import { env } from '../config/env.js';
import { PAYMENT_METHODS } from '../data/storeOptions.js';
import {
  MAX_FAILED_ATTEMPTS,
  MAX_OTP_TRIES,
  ONLINE_METHODS,
  PAYMENT_SESSION_MINUTES,
  TEST_CARDS,
  TEST_OTP,
  WALLET_REQUEST_SECONDS,
} from '../data/testPayments.js';
import { queueEmail } from '../emails/mailer.js';
import { newOrderAlertEmail, orderConfirmationEmail } from '../emails/templates.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { checkCard, digitsOnly } from '../utils/cards.js';
import { canOpenOrder, normalizeOrderNumber } from '../utils/orderAccess.js';
import { assertValid } from '../utils/validate.js';

const OPEN_STATES = ['open', 'authenticating', 'waiting'];
const WALLETS = ['jazzcash', 'easypaisa'];
const METHOD_LABELS = Object.fromEntries(PAYMENT_METHODS.map((method) => [method.id, method.label]));
const NOT_A_TEST_CARD = 'This store is in test mode — only the test cards shown on this page work.';
const ENDED = {
  paid: 'This payment is already complete.',
  failed: 'This payment page was closed after too many failed attempts. Start a new payment from your order page.',
  cancelled: 'This payment was cancelled. Start a new payment from your order page.',
  expired: 'This payment page has expired. Start a new payment from your order page.',
};

const addEvent = (payment, text) => payment.events.push({ at: new Date(), text });

const newTransactionId = () => `TXN${Date.now().toString().slice(-7)}${randomInt(10000, 100000)}`;

export async function closeOpenSessions(orderId, reason) {
  await Payment.updateMany(
    { orderId, status: { $in: OPEN_STATES } },
    { $set: { status: 'cancelled' }, $push: { events: { at: new Date(), text: reason } } },
  );
}

export async function createPaymentSession(order) {
  await closeOpenSessions(order.id, 'Closed: a new payment page was opened');
  return Payment.create({
    id: `pay_${randomBytes(12).toString('hex')}`,
    orderId: order.id,
    method: ONLINE_METHODS.includes(order.payment.id) ? order.payment.id : 'card',
    amount: order.totals.total,
    expiresAt: new Date(Date.now() + PAYMENT_SESSION_MINUTES * 60 * 1000),
    events: [{ at: new Date(), text: 'Payment page opened' }],
  });
}

function pakistaniMobile(phone) {
  const digits = digitsOnly(phone);
  if (/^03\d{9}$/.test(digits)) return digits;
  if (/^923\d{9}$/.test(digits)) return `0${digits.slice(2)}`;
  return '';
}

const formatMobile = (digits) => `${digits.slice(0, 4)}-${digits.slice(4)}`;

function pageData(payment, order) {
  const mobile = order ? pakistaniMobile(order.contact.phone) : '';
  return {
    payment: {
      id: payment.id,
      orderId: payment.orderId,
      method: payment.method,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      card: payment.card?.last4 ? { brand: payment.card.brand, last4: payment.card.last4 } : null,
      walletNumber: payment.walletNumber,
      lastError: payment.lastError,
      otpTriesLeft: MAX_OTP_TRIES - payment.otpTries,
      attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - payment.failedAttempts),
      expiresAt: payment.expiresAt,
      requestExpiresAt: payment.requestExpiresAt,
      transactionId: payment.transactionId,
      paidAt: payment.paidAt,
    },
    order: order && {
      id: order.id,
      items: order.items.map(({ name, finishLabel, quantity, price }) => ({ name, finishLabel, quantity, price })),
      totals: order.totals,
      email: order.contact.email,
      customerName: `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`.trim(),
      phoneEnding: digitsOnly(order.contact.phone).slice(-4),
      walletSuggestion: mobile ? formatMobile(mobile) : '',
    },
    returnUrl: order ? `/order/${order.id}?key=${order.accessKey}` : '/',
    serverTime: new Date(),
  };
}

async function loadPayment(id) {
  const payment = typeof id === 'string' && /^pay_[a-f0-9]{24}$/.test(id) ? await Payment.findOne({ id }) : null;
  if (!payment) throw new ApiError(404, 'This payment page doesn’t exist. Please use the link from your order page.');

  const now = Date.now();
  if (OPEN_STATES.includes(payment.status) && payment.expiresAt.getTime() < now) {
    payment.status = 'expired';
    addEvent(payment, 'Payment page expired');
    await payment.save();
  } else if (payment.status === 'waiting' && payment.requestExpiresAt && payment.requestExpiresAt.getTime() < now) {
    payment.status = 'open';
    noteFailure(payment, 'The payment request expired before it was approved. Send a new request to try again.');
    await payment.save();
  }
  return payment;
}

const findOrder = (payment) => Order.findOne({ id: payment.orderId }).select('+accessKey');

function assertState(payment, states) {
  if (states.includes(payment.status)) return;
  throw new ApiError(409, ENDED[payment.status] ?? 'Please finish the current step first.');
}

async function loadPayableOrder(payment) {
  const order = await findOrder(payment);
  if (!order || order.status !== 'pending_payment' || order.paymentStatus !== 'unpaid') {
    payment.status = 'cancelled';
    addEvent(payment, 'Closed: the order no longer needs paying');
    await payment.save();
    throw new ApiError(409, 'This order can no longer be paid — it was already paid or cancelled.');
  }
  return order;
}

function noteFailure(payment, message) {
  payment.failedAttempts += 1;
  payment.lastError = message;
  addEvent(payment, `Failed: ${message}`);
  if (payment.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    payment.status = 'failed';
    addEvent(payment, 'Closed after too many failed attempts');
  }
}

async function fail(payment, message) {
  noteFailure(payment, message);
  await payment.save();
  throw new ApiError(402, payment.status === 'failed' ? ENDED.failed : message);
}

async function completePayment(payment, order) {
  const now = new Date();
  const transactionId = newTransactionId();
  const isCard = payment.method === 'card';
  const details = {
    id: payment.method,
    label: METHOD_LABELS[payment.method],
    cardBrand: isCard ? payment.card.brand : null,
    cardLast4: isCard ? payment.card.last4 : null,
    walletNumber: isCard ? null : payment.walletNumber,
    transactionId,
    paidAt: now,
  };

  const paidOrder = await Order.findOneAndUpdate(
    { id: order.id, status: 'pending_payment', paymentStatus: 'unpaid' },
    {
      $set: { payment: details, paymentStatus: 'paid', status: 'processing', updatedAt: now },
      $push: { history: { status: 'processing', at: now, note: `Paid online — ${details.label}, transaction ${transactionId}` } },
    },
    { new: true },
  ).select('+accessKey');
  if (!paidOrder) {
    payment.status = 'cancelled';
    addEvent(payment, 'Closed: the order no longer needs paying');
    await payment.save();
    throw new ApiError(409, 'This order can no longer be paid — it was already paid or cancelled.');
  }

  payment.status = 'paid';
  payment.transactionId = transactionId;
  payment.paidAt = now;
  payment.lastError = '';
  addEvent(payment, `Paid — transaction ${transactionId}`);
  await payment.save();

  queueEmail(orderConfirmationEmail(paidOrder, paidOrder.accessKey));
  if (env.email.notify) queueEmail(newOrderAlertEmail(paidOrder));
  return paidOrder;
}

export async function getPayment(req, res) {
  const payment = await loadPayment(req.params.id);
  res.json(pageData(payment, await findOrder(payment)));
}

export async function payWithCard(req, res) {
  const payment = await loadPayment(req.params.id);
  assertState(payment, ['open']);
  const order = await loadPayableOrder(payment);

  const { errors, brand, digits } = checkCard(req.body);
  assertValid(errors);
  const testCard = TEST_CARDS[digits];
  if (!testCard) throw new ApiError(400, NOT_A_TEST_CARD, { cardNumber: NOT_A_TEST_CARD });

  payment.method = 'card';
  payment.card = { brand: brand.label, last4: digits.slice(-4) };
  payment.lastError = '';
  addEvent(payment, `${brand.label} ending in ${digits.slice(-4)} entered`);
  if (testCard.result === 'declined') return fail(payment, testCard.message);

  payment.status = 'authenticating';
  payment.otpTries = 0;
  addEvent(payment, 'Verification code sent (3-D Secure)');
  await payment.save();
  return res.json(pageData(payment, order));
}

export async function verifyCardCode(req, res) {
  const payment = await loadPayment(req.params.id);
  assertState(payment, ['authenticating']);
  const order = await loadPayableOrder(payment);

  const code = String(req.body.code ?? '').trim();
  if (!/^\d{6}$/.test(code)) {
    const message = 'Enter the 6-digit code.';
    throw new ApiError(400, message, { code: message });
  }
  if (code !== TEST_OTP) {
    payment.otpTries += 1;
    if (payment.otpTries >= MAX_OTP_TRIES) {
      payment.status = 'open';
      return fail(payment, 'Card verification failed — the code was wrong 3 times. Try again or use another card.');
    }
    addEvent(payment, 'Wrong verification code');
    await payment.save();
    const left = MAX_OTP_TRIES - payment.otpTries;
    const message = `That code isn’t right. ${left} ${left === 1 ? 'try' : 'tries'} left.`;
    throw new ApiError(400, message, { code: message });
  }

  const paidOrder = await completePayment(payment, order);
  return res.json(pageData(payment, paidOrder));
}

export async function requestWalletPayment(req, res) {
  const payment = await loadPayment(req.params.id);
  assertState(payment, ['open']);
  const order = await loadPayableOrder(payment);

  const method = WALLETS.includes(req.body.method) ? req.body.method : null;
  const number = digitsOnly(req.body.number);
  const cnic = String(req.body.cnic ?? '').trim();
  const errors = {};
  if (!method) errors.method = 'Please choose JazzCash or Easypaisa.';
  if (!/^03\d{9}$/.test(number)) errors.walletNumber = 'Enter an 11-digit mobile number, e.g. 0300-1234567.';
  if (method === 'jazzcash' && !/^\d{6}$/.test(cnic)) errors.cnic = 'Enter the last 6 digits of your CNIC.';
  assertValid(errors);

  payment.method = method;
  payment.walletNumber = formatMobile(number);
  payment.status = 'waiting';
  payment.requestExpiresAt = new Date(Date.now() + WALLET_REQUEST_SECONDS * 1000);
  payment.lastError = '';
  addEvent(payment, `${METHOD_LABELS[method]} payment request sent to ${payment.walletNumber}`);
  await payment.save();
  res.json(pageData(payment, order));
}

export async function approveWalletPayment(req, res) {
  const payment = await loadPayment(req.params.id);
  assertState(payment, ['waiting']);
  const order = await loadPayableOrder(payment);
  addEvent(payment, `Approved in the ${METHOD_LABELS[payment.method]} app`);
  const paidOrder = await completePayment(payment, order);
  res.json(pageData(payment, paidOrder));
}

export async function declineWalletPayment(req) {
  const payment = await loadPayment(req.params.id);
  assertState(payment, ['waiting']);
  payment.status = 'open';
  return fail(payment, `The payment request was declined in the ${METHOD_LABELS[payment.method]} app.`);
}

export async function restartPayment(req, res) {
  const payment = await loadPayment(req.params.id);
  assertState(payment, OPEN_STATES);
  if (payment.status !== 'open') {
    addEvent(payment, payment.status === 'waiting' ? 'Request withdrawn by the customer' : 'Verification left by the customer');
    payment.status = 'open';
    await payment.save();
  }
  res.json(pageData(payment, await findOrder(payment)));
}

export async function cancelPayment(req, res) {
  const payment = await loadPayment(req.params.id);
  if (OPEN_STATES.includes(payment.status)) {
    payment.status = 'cancelled';
    addEvent(payment, 'Cancelled by the customer');
    await payment.save();
  }
  res.json(pageData(payment, await findOrder(payment)));
}

export async function startPayment(req, res) {
  const order = await Order.findOne({ id: normalizeOrderNumber(req.params.id) }).select('+accessKey');
  if (!(await canOpenOrder(req, order, req.body.key))) throw new ApiError(404, 'Order not found.');
  if (order.status !== 'pending_payment' || order.paymentStatus !== 'unpaid' || !ONLINE_METHODS.includes(order.payment.id)) {
    throw new ApiError(409, 'This order doesn’t need paying.');
  }
  const payment = await createPaymentSession(order);
  res.status(201).json({ payment: { id: payment.id } });
}

export async function listOrderPayments(req, res) {
  const payments = await Payment.find({ orderId: normalizeOrderNumber(req.params.id) }).sort({ createdAt: -1, _id: -1 });
  res.json({ payments });
}