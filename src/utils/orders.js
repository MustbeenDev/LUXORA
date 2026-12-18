
/**
 * Order helpers shared by customer pages, tracking pages and admin panel.
 * Supports both legacy orders and marketplace seller suborders.
 */

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const isValidDate = (value) =>
  value != null && !Number.isNaN(new Date(value).getTime());

export const formatOrderDate = (iso) =>
  isValidDate(iso) ? dateFormat.format(new Date(iso)) : 'Date unavailable';

export const formatOrderDateTime = (iso) =>
  isValidDate(iso) ? dateTimeFormat.format(new Date(iso)) : 'Date unavailable';

/** Orders placed with this email address (newest first). */
export const getOrdersForEmail = (orders = [], email = '') =>
  orders.filter(
    (order) =>
      (order.contact?.email || '').toLowerCase() === email.toLowerCase()
  );

export const getOrderItemCount = (order) =>
  (order?.items || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );

export const getCustomerName = (order) =>
  `${order?.shippingAddress?.firstName || ''} ${
    order?.shippingAddress?.lastName || ''
  }`.trim();

/* --------------------------------- Status --------------------------------- */

/** Every supported order status, in normal progression order. */
export const ORDER_STATUSES = [
  { id: 'pending_payment', label: 'Awaiting payment', tone: 'gold' },
  { id: 'processing', label: 'Processing', tone: 'olive' },
  { id: 'shipped', label: 'Shipped', tone: 'olive' },
  { id: 'out_for_delivery', label: 'Out for delivery', tone: 'olive' },
  { id: 'delivered', label: 'Delivered', tone: 'done' },
  { id: 'cancelled', label: 'Cancelled', tone: 'muted' },
];

export const STATUS_BADGE_CLASSES = {
  olive: 'bg-olive/10 text-olive',
  gold: 'bg-gold/15 text-ink',
  done: 'bg-olive text-white',
  muted: 'bg-line text-muted',
};

const isWallet = (order) =>
  ['jazzcash', 'easypaisa'].includes(order?.payment?.id);

/**
 * Status id of an order or seller suborder.
 * Older records receive a sensible default.
 */
export function getOrderStatusId(order = {}) {
  if (ORDER_STATUSES.some((status) => status.id === order.status)) {
    return order.status;
  }

  if (
    isWallet(order) &&
    order.paymentStatus !== 'paid'
  ) {
    return 'pending_payment';
  }

  return 'processing';
}

/** { id, label, tone } for status badges. */
export const getOrderStatus = (order) => {
  const id = getOrderStatusId(order);

  return ORDER_STATUSES.find((status) => status.id === id) || {
    id,
    label: String(id).replaceAll('_', ' '),
    tone: 'muted',
  };
};

/** 'paid' | 'unpaid' | 'refunded' */
export function getPaymentStatus(order = {}) {
  if (order.paymentStatus) return order.paymentStatus;

  if (order.payment?.id === 'card') return 'paid';

  if (
    order.payment?.id === 'cod' &&
    getOrderStatusId(order) === 'delivered'
  ) {
    return 'paid';
  }

  return 'unpaid';
}

export const PAYMENT_STATUS_LABELS = {
  paid: 'Paid',
  unpaid: 'Unpaid',
  refunded: 'Refunded',
};

/** Orders that need the shop's attention. */
export const needsAction = (order) =>
  ['pending_payment', 'processing'].includes(getOrderStatusId(order));

/* ------------------------------ Order tracking ----------------------------- */

/** "#lx 1234567" → "LX-1234567" */
export const normalizeOrderNumber = (value = '') =>
  String(value)
    .trim()
    .toUpperCase()
    .replace(/^#/, '')
    .replace(/\s+/g, '')
    .replace(/^LX-?/, 'LX-');

/** Tracking progression stages. */
const STAGE = {
  pending_payment: 1,
  processing: 1,
  shipped: 2,
  out_for_delivery: 3,
  delivered: 5,
};

/**
 * Safely finds the latest timestamp for a particular status.
 * Supports both parent orders and seller suborders.
 */
function getStatusTimestamp(order, status) {
  const history = Array.isArray(order?.history) ? order.history : [];

  const entry = [...history]
    .reverse()
    .find((item) => item?.status === status && item?.at);

  return entry?.at || null;
}

function getStatusDetail(order, status, fallback) {
  const timestamp = getStatusTimestamp(order, status);

  return timestamp ? formatOrderDate(timestamp) : fallback;
}

/**
 * Steps shown on Track Order, order confirmation and seller shipments.
 *
 * Works with:
 * - Parent marketplace orders
 * - Seller suborders
 * - Legacy orders
 *
 * State: 'done' | 'current' | 'upcoming' | 'cancelled'
 */
export function getTrackingSteps(order = {}) {
  const statusId = getOrderStatusId(order);

  const placed = {
    id: 'placed',
    label: 'Order placed',
    detail: isValidDate(order.createdAt)
      ? formatOrderDate(order.createdAt)
      : 'Your order has been received.',
    state: 'done',
  };

  if (statusId === 'cancelled') {
    const timestamp = getStatusTimestamp(order, 'cancelled');

    return [
      placed,
      {
        id: 'cancelled',
        label: 'Cancelled',
        detail: timestamp
          ? `Cancelled on ${formatOrderDate(timestamp)}. Contact us if you have any questions.`
          : 'This order was cancelled.',
        state: 'cancelled',
      },
    ];
  }

  const stage = STAGE[statusId] ?? 1;

  const stateFor = (stepStage) => {
    if (stage > stepStage) return 'done';
    return stage === stepStage ? 'current' : 'upcoming';
  };

  const second =
    statusId === 'pending_payment'
      ? {
          id: 'payment',
          label: 'Awaiting payment',
          detail: 'Complete the payment to confirm your order.',
          state: 'current',
        }
      : {
          id: 'processing',
          label: 'Processing',
          detail:
            stage > 1
              ? getStatusDetail(
                  order,
                  'processing',
                  'Prepared for dispatch'
                )
              : 'We’re preparing your items for dispatch.',
          state: stateFor(1),
        };

  const deliveryEta = order.delivery?.eta;

  return [
    placed,
    second,
    {
      id: 'shipped',
      label: 'Shipped',
      detail:
        stage >= 2
          ? getStatusDetail(order, 'shipped', 'On its way to you')
          : 'We’ll email you when your order leaves our warehouse.',
      state: stateFor(2),
    },
    {
      id: 'out_for_delivery',
      label: 'Out for delivery',
      detail:
        stage >= 3
          ? getStatusDetail(
              order,
              'out_for_delivery',
              'With our delivery team'
            )
          : 'Our team will call before arriving.',
      state: stateFor(3),
    },
    {
      id: 'delivered',
      label: 'Delivered',
      detail:
        statusId === 'delivered'
          ? getStatusDetail(order, 'delivered', 'Delivered')
          : deliveryEta
            ? `Estimated ${deliveryEta}`
            : 'Delivery estimate will be updated soon.',
      state: statusId === 'delivered' ? 'done' : 'upcoming',
    },
  ];
}
