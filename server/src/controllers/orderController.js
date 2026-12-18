import { randomBytes, randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { COUNTRIES, ORDER_STATUSES, PAYMENT_METHODS } from '../data/storeOptions.js';
import { emailsEnabled, queueEmail } from '../emails/mailer.js';
import {
  newOrderAlertEmail,
  orderConfirmationEmail,
  orderUpdateEmail,
} from '../emails/templates.js';
import { getSessionUser } from '../middleware/auth.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import SellerListing from '../models/SellerListing.js';
import SupplierProduct from '../models/SupplierProduct.js';
import { ApiError } from '../utils/ApiError.js';
import {
  canOpenOrder,
  normalizeOrderNumber,
} from '../utils/orderAccess.js';
import {
  getDeliveryRates,
  getEtaWindow,
  priceOrder,
} from '../utils/pricing.js';
import { createSampleOrders } from '../utils/sampleOrders.js';
import {
  assertValid,
  isEmail,
  normalizeEmail,
  text,
} from '../utils/validate.js';
import { closeOpenSessions } from './paymentController.js';
import { refundStripePayment } from './stripeController.js';
import {
  recordCodCollectionAccounting,
  recordMarketplaceSaleAccounting,
  recordOrderRefundAccounting,
  recordPartialOrderPaymentAccounting,
  recordPlatformCogsAccounting,
} from '../services/accountingService.js';
import {
  logOrderSaleMovements,
  releaseReservation,
  reserveOrderInventory,
  restoreOrderInventory,
} from '../services/inventoryService.js';
import {
  applyParentStatusToSellerOrders,
  buildSellerOrders,
  deriveParentStatusFromSellers,
  escapeRegex,
  getMarketplaceSettings,
  getSellerNames,
  roundMoney,
  sameId,
  syncSellerOrderPayments,
} from '../services/marketplaceService.js';

const digitsOnly = (value) => String(value || '').replace(/\D/g, '');
const ACCEPTED_PAYMENT_IDS = ['card', 'cod'];
const NOT_FOUND = 'We couldn’t find an order with these details.';
const EMAILED_STATUSES = [
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

async function newOrderNumber() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const id = `LX-${randomInt(1000000, 10000000)}`;

    if (!(await Order.exists({ id }))) {
      return id;
    }
  }

  throw new Error('Could not create a free order number.');
}

function checkCheckout(body) {
  const contact = {
    email: normalizeEmail(body.contact?.email),
    phone: text(body.contact?.phone),
  };

  const raw = body.shippingAddress ?? {};

  const address = Object.fromEntries(
    [
      'firstName',
      'lastName',
      'address',
      'apartment',
      'city',
      'province',
      'postalCode',
      'country',
    ].map((field) => [field, text(raw[field])]),
  );

  const payment = body.payment ?? {};

  const paymentMethod = PAYMENT_METHODS.find(
    (method) =>
      method.id === payment.id &&
      ACCEPTED_PAYMENT_IDS.includes(method.id),
  );

  const notes = text(body.notes);
  const errors = {};

  if (!contact.email) {
    errors.email = 'Please enter your email address.';
  } else if (!isEmail(contact.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const phoneDigits = digitsOnly(contact.phone).length;

  if (!phoneDigits) {
    errors.phone = 'Please enter your phone number.';
  } else if (phoneDigits < 10 || phoneDigits > 15) {
    errors.phone = 'Please enter a valid phone number.';
  }

  const required = (field, message) => {
    if (!address[field]) {
      errors[field] = message;
    }
  };

  required('firstName', 'Please enter your first name.');
  required('lastName', 'Please enter your last name.');
  required('address', 'Please enter your street address.');
  required('city', 'Please enter your city.');
  required('province', 'Please enter your province.');

  if (!COUNTRIES[address.country]) {
    errors.country = 'Please select your country.';
  }

  if (
    address.postalCode &&
    !/^[A-Za-z0-9 -]{3,10}$/.test(address.postalCode)
  ) {
    errors.postalCode = 'Please enter a valid postal code.';
  }

  const limits = {
    firstName: 50,
    lastName: 50,
    address: 120,
    apartment: 60,
    city: 60,
    province: 60,
  };

  Object.entries(limits).forEach(([field, max]) => {
    if (!errors[field] && address[field].length > max) {
      errors[field] = `Please use ${max} characters or fewer.`;
    }
  });

  if (notes.length > 500) {
    errors.notes = 'Please keep the note under 500 characters.';
  }

  const savedPayment = {
    id: paymentMethod?.id,
    label: paymentMethod?.label,
    cardBrand: null,
    cardLast4: null,
    walletNumber: null,
  };

  if (!paymentMethod) {
    errors.payment = 'Please choose a payment method.';
  }

  assertValid(errors);

  address.country = COUNTRIES[address.country];

  return {
    contact,
    address,
    payment: savedPayment,
    notes,
  };
}

/* -------------------------------------------------------------
   Marketplace helpers
------------------------------------------------------------- */

function sellerOwnsOrder(order, sellerId) {
  return (order.sellerOrders || []).some((sellerOrder) => sameId(sellerOrder.sellerId, sellerId));
}

function getSellerOrder(order, sellerId, sellerOrderNumber) {
  return (order.sellerOrders || []).find(
    (sellerOrder) =>
      sameId(sellerOrder.sellerId, sellerId) &&
      (!sellerOrderNumber || sellerOrder.sellerOrderNumber === sellerOrderNumber),
  );
}

function removeInternalItemFields(items = []) {
  return items.map((item) => {
    const safeItem = item?.toObject ? item.toObject() : { ...item };
    delete safeItem.costPrice;
    return safeItem;
  });
}

/**
 * Creates customer-safe seller shipments for order tracking.
 */
async function buildPublicSellerShipments(publicOrder) {
  let sellerOrders = Array.isArray(publicOrder.sellerOrders) ? publicOrder.sellerOrders : [];

  const sellerNames = await getSellerNames([
    ...sellerOrders.map((item) => item.sellerId),
    ...(publicOrder.items || []).map((item) => item.sellerId),
  ]);

  if (!sellerOrders.length) {
    const groups = new Map();

    for (const item of publicOrder.items || []) {
      if (!item.sellerId) continue;
      const sellerId = String(item.sellerId);
      if (!groups.has(sellerId)) groups.set(sellerId, []);
      groups.get(sellerId).push(item);
    }

    sellerOrders = [...groups.entries()].map(([sellerId, items], index) => {
      const subtotal = items.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      );

      return {
        sellerId,
        sellerName: sellerNames.get(sellerId) || 'Marketplace Seller',
        sellerOrderNumber: `${publicOrder.id}-S${String(index + 1).padStart(2, '0')}`,
        items,
        totals: { subtotal, discount: 0, shipping: 0, total: subtotal },
        status: publicOrder.status,
        paymentStatus: publicOrder.paymentStatus,
        amountPaid: 0,
        balanceDue: 0,
        history: publicOrder.history || [],
      };
    });
  }

  return sellerOrders.map(({ commissionRate, commissionAmount, sellerEarnings, ...sellerOrder }) => {
    const sellerId = String(sellerOrder.sellerId || '');

    return {
      ...sellerOrder,
      sellerName: sellerOrder.sellerName || sellerNames.get(sellerId) || 'Marketplace Seller',
      items: removeInternalItemFields(sellerOrder.items || []),
    };
  });
}

/* ------------------------------------------------------------------
   Shop
------------------------------------------------------------------ */

/**
 * POST /api/orders
 */
export async function createOrder(req, res) {
  const { contact, address, payment, notes } = checkCheckout(req.body);

  const { items, delivery, totals } = await priceOrder({
    lines: req.body.items,
    couponCode: req.body.couponCode,
    deliveryId: req.body.delivery,
  });

  const expectedTotal = Number(req.body.expectedTotal);

  if (
    Number.isFinite(expectedTotal) &&
    Math.abs(expectedTotal - totals.total) > 0.004
  ) {
    const message =
      'Some prices changed while you were checking out. Please check the new total and place your order again.';

    throw new ApiError(409, message, { total: message });
  }

  const user = await getSessionUser(req);
  const payOnline = payment.id === 'card';
  const accessKey = randomBytes(24).toString('hex');
  const orderNumber = await newOrderNumber();
  const { commissionRate } = await getMarketplaceSettings();

  const sellerOrders = await buildSellerOrders(items, orderNumber, commissionRate);

  // Atomic stock reservation for seller listings AND platform products.
  const { inventory, reserved } = await reserveOrderInventory(items);

  let order;

  try {
    order = await Order.create({
      id: orderNumber,
      accessKey,
      userId: user?._id ?? null,
      contact,
      shippingAddress: address,
      notes,
      delivery: {
        id: delivery.id,
        label: delivery.label,
        eta: getEtaWindow(delivery.days),
        cost: totals.shipping,
      },
      payment,
      items,
      sellerOrders,
      totals,
      inventory,
      status: payOnline ? 'pending_payment' : 'processing',
      paymentStatus: 'unpaid',
      amountPaid: 0,
      balanceDue: totals.total,
      history: [],
    });
  } catch (error) {
    await releaseReservation(reserved);
    throw error;
  }

  await logOrderSaleMovements(order, reserved);

  res.status(201).json({
    order: order.toPublic(),
    accessKey,
    payment: null,
  });

  if (!payOnline) {
    queueEmail(orderConfirmationEmail(order, accessKey));

    if (env.email.notify) {
      queueEmail(newOrderAlertEmail(order));
    }
  }
}

/**
 * GET /api/orders/:id?key=…
 */
export async function getOrder(req, res) {
  const order = await Order.findOne({
    id: normalizeOrderNumber(req.params.id),
  }).select('+accessKey');

  if (!(await canOpenOrder(req, order, req.query.key))) {
    throw new ApiError(404, 'Order not found.');
  }

  res.json({
    order: order.toPublic(),
  });
}

/**
 * POST /api/orders/track
 */
export async function trackOrder(req, res) {
  const id = normalizeOrderNumber(req.body.orderNumber);
  const contact = text(req.body.contact).toLowerCase();

  const order =
    /^LX-\d{4,}$/.test(id) && contact
      ? await Order.findOne({ id })
      : null;

  const lastDigits = (value) =>
    digitsOnly(value).slice(-10);

  const matches =
    order &&
    (contact.includes('@')
      ? String(order.contact?.email || '').toLowerCase() === contact
      : lastDigits(contact).length >= 7 &&
        lastDigits(order.contact?.phone) === lastDigits(contact));

  if (!matches) {
    throw new ApiError(404, NOT_FOUND);
  }

  const publicOrder = order.toPublic();

  publicOrder.sellerOrders =
    await buildPublicSellerShipments(publicOrder);

  res.json({
    order: publicOrder,
  });
}

/**
 * GET /api/account/orders
 */
export async function listMyOrders(req, res) {
  const orders = await Order.find({
    userId: req.user._id,
  }).sort({ createdAt: -1 });

  res.json({
    orders: orders.map((order) => order.toPublic()),
  });
}

/* ------------------------------------------------------------------
   Admin (platform administrators: admin and super_admin)
------------------------------------------------------------------ */

/** Order filter for ?seller= (Store Owner user id) and ?supplier= (Supplier id). */
async function buildAdminOrderFilter(query = {}) {
  const filter = {};

  if (query.seller) {
    if (!mongoose.isValidObjectId(query.seller)) {
      throw new ApiError(400, 'Invalid Store Owner ID.');
    }
    filter['sellerOrders.sellerId'] = new mongoose.Types.ObjectId(String(query.seller));
  }

  if (query.supplier) {
    if (!mongoose.isValidObjectId(query.supplier)) {
      throw new ApiError(400, 'Invalid supplier ID.');
    }

    // Orders containing catalog products this supplier supplies.
    const catalogIds = await SupplierProduct.find({
      supplier: query.supplier,
      catalogProduct: { $ne: null },
    }).distinct('catalogProduct');

    const numericIds = catalogIds.length
      ? await Product.find({ _id: { $in: catalogIds } }).distinct('id')
      : [];

    filter.$or = [
      { 'items.catalogProductId': { $in: catalogIds } },
      { 'items.id': { $in: numericIds } },
    ];
  }

  if (ORDER_STATUSES.includes(query.status)) {
    filter.status = query.status;
  }

  if (query.search && String(query.search).trim()) {
    const term = escapeRegex(String(query.search).trim().slice(0, 60));
    const searchFilter = [
      { id: { $regex: term, $options: 'i' } },
      { 'contact.email': { $regex: term, $options: 'i' } },
      { 'items.name': { $regex: term, $options: 'i' } },
    ];

    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchFilter }];
      delete filter.$or;
    } else {
      filter.$or = searchFilter;
    }
  }

  return filter;
}

/**
 * GET /api/admin/orders
 * Every marketplace order. Optional filters: ?seller=&supplier=&status=&search=
 */
export async function listOrders(req, res) {
  const filter = await buildAdminOrderFilter(req.query);

  const orders = await Order.find(filter).sort({
    createdAt: -1,
  });

  res.json({ orders });
}

/**
 * PATCH /api/admin/orders/:id
 * Platform admin: order status, payments, refunds, cancellations.
 * (Store Owners update their own sub-orders through /api/seller/orders.)
 */
export async function updateOrder(req, res) {
  const order = await Order.findOne({
    id: normalizeOrderNumber(req.params.id),
  }).select('+accessKey');

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const {
    status,
    paymentStatus,
    paymentAmount,
    paymentMethod,
  } = req.body;

  const wasWaitingForPayment =
    order.status === 'pending_payment';

  const wasUnpaid = order.paymentStatus === 'unpaid';

  let emailKind = null;
  const now = new Date();

  const addHistory = (nextStatus, note) => {
    order.history.push({
      status: nextStatus,
      at: now,
      note: text(note).slice(0, 300),
    });

    order.status = nextStatus;
  };

  if (status !== undefined) {
    if (!ORDER_STATUSES.includes(status)) {
      throw new ApiError(400, 'Please choose a valid status.');
    }

    if (status === order.status) {
      throw new ApiError(
        400,
        'The order already has this status.',
      );
    }

    if (
      status === 'cancelled' &&
      ['shipped', 'out_for_delivery', 'delivered'].includes(order.status)
    ) {
      throw new ApiError(
        400,
        'A shipped or delivered order cannot be cancelled through this action.',
      );
    }

    if (status === 'cancelled') {
      await restoreOrderInventory(
        order,
        text(req.body.note) || 'Order cancelled by admin',
      );
    }

    addHistory(status, req.body.note);

    // Store Owners see the same outcome on their sub-orders.
    applyParentStatusToSellerOrders(order, status, text(req.body.note).slice(0, 300));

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
          'Collect the remaining payment before delivery.',
        );
      }

      order.paymentStatus = 'paid';
    }

    if (EMAILED_STATUSES.includes(status)) {
      emailKind = status;
    }
  } else if (paymentAmount !== undefined) {
    if (
      order.status === 'cancelled' ||
      order.paymentStatus === 'refunded'
    ) {
      throw new ApiError(
        400,
        'This order cannot receive payments.',
      );
    }

    const amount = Number(paymentAmount);

    const balance = Math.max(
      0,
      Number(order.totals.total) -
        Number(order.amountPaid || 0),
    );

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > balance + 0.001
    ) {
      throw new ApiError(400, 'Invalid payment amount.');
    }

    const method =
      paymentMethod ||
      (order.payment.id === 'cod' ? 'cash' : null);

    if (!['cash', 'bank', 'transfer'].includes(method)) {
      throw new ApiError(
        400,
        'Choose a valid payment method.',
      );
    }

    const paymentEntry = {
      amount,
      method,
      paidAt: now,
    };

    order.paymentEntries.push(paymentEntry);

    // The saved entry (with its generated _id) is the last one in the array.
    const savedEntry = order.paymentEntries[order.paymentEntries.length - 1];

    order.amountPaid =
      Number(order.amountPaid || 0) + amount;

    order.balanceDue = Math.max(
      0,
      Number(order.totals.total) - order.amountPaid,
    );

    order.paymentStatus =
      order.balanceDue <= 0.001 ? 'paid' : 'partial';

    await recordPartialOrderPaymentAccounting({
      paymentId: savedEntry._id.toString(),
      orderId: order.id,
      amount,
      paymentMethod: method,
      currency: 'USD',
      date: now,
      createdBy: req.user?._id || null,
    });

    if (
      order.paymentStatus === 'paid' &&
      wasWaitingForPayment
    ) {
      addHistory('processing', 'Payment received');
      emailKind = 'payment_received';
    }
  } else if (paymentStatus === 'paid') {
    if (order.paymentStatus !== 'unpaid') {
      throw new ApiError(
        400,
        'This order isn’t waiting for payment.',
      );
    }

    const amount = Number(order.totals.total || 0);

    const method =
      paymentMethod ||
      (order.payment.id === 'cod' ? 'cash' : 'bank');

    if (!['cash', 'bank', 'transfer'].includes(method)) {
      throw new ApiError(
        400,
        'Invalid payment method.',
      );
    }

    const paymentEntry = {
      amount,
      method,
      paidAt: now,
    };

    order.paymentEntries.push(paymentEntry);

    // The saved entry (with its generated _id) is the last one in the array.
    const savedEntry = order.paymentEntries[order.paymentEntries.length - 1];
    order.amountPaid = amount;
    order.balanceDue = 0;
    order.paymentStatus = 'paid';

    await recordPartialOrderPaymentAccounting({
      paymentId: savedEntry._id.toString(),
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
    if (order.paymentStatus !== 'paid') {
      throw new ApiError(
        400,
        'Only paid orders can be refunded.',
      );
    }

    await refundStripePayment(order);

    await recordOrderRefundAccounting({
      order,
      paymentMethod:
        order.payment?.id === 'card'
          ? 'stripe'
          : order.paymentEntries?.at(-1)?.method || 'cash',
      date: new Date(),
      createdBy: req.user?._id || null,
    });

    order.paymentStatus = 'refunded';
    emailKind = 'refunded';
  } else {
    throw new ApiError(400, 'Nothing to change.');
  }

  order.updatedAt = now;

  // Keep every Store Owner's sub-order payment in step with the customer payment.
  syncSellerOrderPayments(order);

  await order.save();

  if (
    order.status === 'delivered' &&
    order.paymentStatus === 'paid'
  ) {
    // Splits the sale into Store Owner earnings, platform commission and
    // platform revenue; COGS is booked only for platform-owned items.
    await recordMarketplaceSaleAccounting({
      order,
      date: now,
      createdBy: req.user?._id || null,
    });

    await recordPlatformCogsAccounting({
      order,
      date: now,
      createdBy: req.user?._id || null,
    });
  }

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

  if (
    paymentStatus === 'refunded' &&
    order.payment.transactionId
  ) {
    await Payment.updateOne(
      {
        orderId: order.id,
        transactionId: order.payment.transactionId,
      },
      {
        $set: {
          refundedAt: now,
        },
        $push: {
          events: {
            at: now,
            text: 'Refunded by the store',
          },
        },
      },
    );
  }

  if (
    wasWaitingForPayment &&
    order.status !== 'pending_payment'
  ) {
    await closeOpenSessions(
      order.id,
      order.status === 'cancelled'
        ? 'Closed: the order was cancelled'
        : 'Closed: the store updated the order',
    );
  }

  const notify =
    emailKind &&
    req.body.notify !== false &&
    !order.demo;

  if (notify) {
    queueEmail(
      orderUpdateEmail(
        order,
        order.accessKey,
        emailKind,
      ),
    );
  }

  res.json({
    order,
    email: notify
      ? emailsEnabled()
        ? 'sent'
        : 'not-set-up'
      : null,
  });
}

/**
 * POST /api/admin/orders/samples
 */
export async function addSampleOrders(req, res) {
  if (!(await Order.exists({ demo: true }))) {
    const [products, rates] = await Promise.all([
      Product.find().sort({ id: 1 }),
      getDeliveryRates(),
    ]);

    const samples = createSampleOrders(products, rates);

    const taken = new Set(
      (
        await Order.find(
          { id: { $in: samples.map((order) => order.id) } },
          { id: 1 },
        )
      ).map((order) => order.id),
    );

    await Order.insertMany(
      samples.filter((order) => !taken.has(order.id)),
    );
  }

  const orders = await Order.find({
    demo: true,
  }).sort({ createdAt: -1 });

  res.status(201).json({ orders });
}

/**
 * DELETE /api/admin/orders/samples
 */
export async function removeSampleOrders(req, res) {
  await Order.deleteMany({ demo: true });

  res.status(204).end();
}
