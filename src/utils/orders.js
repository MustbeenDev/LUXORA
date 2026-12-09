/**
 * Order helpers shared by the customer pages and the admin panel.
 * Orders come from the server (src/services/orderService.js), which also changes their status.
 */

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export const formatOrderDate = (iso) => dateFormat.format(new Date(iso));
export const formatOrderDateTime = (iso) => dateTimeFormat.format(new Date(iso));

/** Orders placed with this email address (newest first). */
export const getOrdersForEmail = (orders, email = '') =>
  orders.filter((order) => order.contact.email.toLowerCase() === email.toLowerCase());

export const getOrderItemCount = (order) => order.items.reduce((sum, item) => sum + item.quantity, 0);

export const getCustomerName = (order) => `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`.trim();

/* --------------------------------- Status --------------------------------- */

/** Every status an order can have, in the order it normally moves through them. */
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

const isWallet = (order) => order.payment.id === 'jazzcash' || order.payment.id === 'easypaisa';

/** Status id of an order. Orders saved before statuses existed get a sensible default. */
export function getOrderStatusId(order) {
  if (ORDER_STATUSES.some((status) => status.id === order.status)) return order.status;
  return isWallet(order) && order.paymentStatus !== 'paid' ? 'pending_payment' : 'processing';
}

/** { id, label, tone } for badges. */
export const getOrderStatus = (order) => {
  const id = getOrderStatusId(order);
  return ORDER_STATUSES.find((status) => status.id === id);
};

/** 'paid' | 'unpaid' | 'refunded' */
export function getPaymentStatus(order) {
  if (order.paymentStatus) return order.paymentStatus;
  if (order.payment.id === 'card') return 'paid';
  if (order.payment.id === 'cod' && getOrderStatusId(order) === 'delivered') return 'paid';
  return 'unpaid';
}

export const PAYMENT_STATUS_LABELS = { paid: 'Paid', unpaid: 'Unpaid', refunded: 'Refunded' };

/** Orders that need the shop's attention (shown as a badge in the admin menu). */
export const needsAction = (order) => ['pending_payment', 'processing'].includes(getOrderStatusId(order));

/* ------------------------------ Order tracking ----------------------------- */

/** "#lx 1234567" → "LX-1234567" */
export const normalizeOrderNumber = (value = '') =>
  value.trim().toUpperCase().replace(/^#/, '').replace(/\s+/g, '').replace(/^LX-?/, 'LX-');

// How far along each status is (used to tick off the tracking steps).
const STAGE = { pending_payment: 1, processing: 1, shipped: 2, out_for_delivery: 3, delivered: 5 };

/**
 * Steps shown on the Track Order and order confirmation pages.
 * state: 'done' | 'current' | 'upcoming' | 'cancelled'
 */
export function getTrackingSteps(order) {
  const statusId = getOrderStatusId(order);
  const reachedAt = (id) => order.history?.findLast((entry) => entry.status === id)?.at;
  const placed = { id: 'placed', label: 'Order placed', detail: formatOrderDate(order.createdAt), state: 'done' };

  if (statusId === 'cancelled') {
    const at = reachedAt('cancelled');
    return [
      placed,
      {
        id: 'cancelled',
        label: 'Cancelled',
        detail: at ? `Cancelled on ${formatOrderDate(at)}. Contact us if you have any questions.` : 'This order was cancelled.',
        state: 'cancelled',
      },
    ];
  }

  const stage = STAGE[statusId];
  const stateFor = (stepStage) => {
    if (stage > stepStage) return 'done';
    return stage === stepStage ? 'current' : 'upcoming';
  };
  const doneDetail = (id, fallback) => (reachedAt(id) ? formatOrderDate(reachedAt(id)) : fallback);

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
          detail: stage > 1 ? doneDetail('processing', 'Prepared for dispatch') : 'We’re preparing your items for dispatch.',
          state: stateFor(1),
        };

  return [
    placed,
    second,
    {
      id: 'shipped',
      label: 'Shipped',
      detail: stage >= 2 ? doneDetail('shipped', 'On its way to you') : 'We’ll email you when your order leaves our warehouse.',
      state: stateFor(2),
    },
    {
      id: 'out_for_delivery',
      label: 'Out for delivery',
      detail: stage >= 3 ? doneDetail('out_for_delivery', 'With our delivery team') : 'Our team will call before arriving.',
      state: stateFor(3),
    },
    {
      id: 'delivered',
      label: 'Delivered',
      detail: statusId === 'delivered' ? doneDetail('delivered', 'Delivered') : `Estimated ${order.delivery.eta}`,
      state: statusId === 'delivered' ? 'done' : 'upcoming',
    },
  ];
}