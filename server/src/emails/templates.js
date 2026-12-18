/**
 * Every email the store sends. Each function returns { to, subject, html, text, link?, replyTo?, headers? }
 * for sendEmail() / queueEmail() in ./mailer.js.
 * 👉 Change the wording here. The look (colours, header, footer) is in ./layout.js.
 */
import { env } from '../config/env.js';
import { BRAND_NAME, CONTACT_TOPICS, WALLET_METHODS } from '../data/storeOptions.js';
import { formatPrice } from '../utils/pricing.js';
import { getStoreDetails, renderEmail } from './layout.js';

/** Full address of a page on the website, e.g. site('/shop'). */
const site = (path) => `${env.siteUrl}${path}`;

const dateTimeFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short' });

/** The order's page. The key lets it open in any browser (guests too); without it, Track Order. */
export const orderLink = (order, accessKey) =>
  accessKey ? site(`/order/${order.id}?key=${accessKey}`) : site(`/track-order?order=${order.id}`);

const addressText = (address) =>
  [
    `${address.firstName} ${address.lastName}`,
    [address.address, address.apartment].filter(Boolean).join(', '),
    `${address.city}, ${address.province}${address.postalCode ? ` ${address.postalCode}` : ''}`,
    address.country,
  ].join('\n');

const isWallet = (order) => WALLET_METHODS.includes(order.payment.id);

/** How the order is paid, as one line. Card and wallet orders are only emailed once they're paid (LUXORA Pay). */
function paymentNote(order) {
  const { payment, totals, paymentStatus } = order;
  if (payment.id === 'card') return ['Paid with ', { b: `${payment.cardBrand} ending in ${payment.cardLast4}` }, '.'];
  if (isWallet(order)) return ['Paid with ', { b: payment.label }, ` (${payment.walletNumber}).`];
  return paymentStatus === 'paid'
    ? 'Paid in cash on delivery.'
    : ['Cash on Delivery — please keep ', { b: formatPrice(totals.total) }, ' ready when your order arrives.'];
}

/* ------------------------------------------------------------------ Orders */

/** To the customer: straight after checkout (cash on delivery) or as soon as the online payment goes through. */
export async function orderConfirmationEmail(order, accessKey) {
  const link = orderLink(order, accessKey);
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const email = await renderEmail({
    subject: `Your ${BRAND_NAME} order ${order.id} is confirmed`,
    preheader: `${count} item${count === 1 ? '' : 's'} · ${formatPrice(order.totals.total)} · Thank you for your order.`,
    blocks: [
      { eyebrow: 'Order confirmed' },
      { heading: `Thank you, ${order.shippingAddress.firstName}!` },
      { p: ['We’ve received your order ', { b: `#${order.id}` }, ' and we’re getting it ready.'] },
      { note: paymentNote(order) },
      { button: 'View your order', url: link },
      { items: order.items, totals: order.totals },
      {
        rows: [
          ['Delivery', `${order.delivery.label}\nEstimated ${order.delivery.eta}`],
          ['Ship to', addressText(order.shippingAddress)],
          ['Phone', order.contact.phone],
          ['Transaction', order.payment.transactionId],
          ['Your note', order.notes],
        ],
      },
      { small: 'We’ll email you again when your order is on its way. Questions? Just reply to this email.' },
    ],
    footer: `You’re receiving this email because you placed an order with ${BRAND_NAME}.`,
  });
  return { ...email, to: order.contact.email, link };
}

/** To you (NOTIFY_EMAIL) when a customer places an order. Replying answers the customer. */
export async function newOrderAlertEmail(order) {
  const { shippingAddress: address, contact, payment, totals } = order;
  const link = site(`/admin/orders/${order.id}`);
  const email = await renderEmail({
    subject: `New order ${order.id} — ${formatPrice(totals.total)}`,
    preheader: `${address.firstName} ${address.lastName} · ${payment.label}`,
    blocks: [
      { eyebrow: 'New order' },
      { heading: `${formatPrice(totals.total)} from ${address.firstName} ${address.lastName}` },
      { button: 'Open in the admin panel', url: link },
      {
        rows: [
          ['Order', `#${order.id}`],
          ['Email', contact.email],
          ['Phone', contact.phone],
          ['Payment', `${payment.label}${order.paymentStatus === 'paid' ? ' (paid)' : ' (not paid yet)'}`],
          ['Transaction', payment.transactionId],
          ['Delivery', `${order.delivery.label} · ${order.delivery.eta}`],
          ['Ship to', addressText(address)],
          ['Customer note', order.notes],
        ],
      },
      { items: order.items, totals },
    ],
    footer: 'Sent to NOTIFY_EMAIL in server/.env.',
  });
  return { ...email, to: env.email.notify, replyTo: contact.email, link };
}

// Status changes the customer is emailed about. `kind` is the new status, 'payment_received' or 'refunded'.
const UPDATES = {
  shipped: {
    eyebrow: 'On its way',
    subject: (order) => `Your order ${order.id} has shipped`,
    heading: 'Your order is on its way',
    text: (order) => [
      { p: ['Good news, ', order.shippingAddress.firstName, ' — order ', { b: `#${order.id}` }, ' has left our workshop.'] },
      { rows: [['Estimated delivery', order.delivery.eta], ['Delivery', order.delivery.label]] },
    ],
    cash: true,
  },
  out_for_delivery: {
    eyebrow: 'Arriving today',
    subject: (order) => `Your order ${order.id} is out for delivery`,
    heading: 'Your order arrives today',
    text: (order) => [{ p: ['Order ', { b: `#${order.id}` }, ' is out for delivery and should reach you today.'] }],
    cash: true,
  },
  delivered: {
    eyebrow: 'Delivered',
    subject: (order) => `Your order ${order.id} has been delivered`,
    heading: 'Your order has arrived',
    text: (order, { returnDays }) => [
      { p: ['Order ', { b: `#${order.id}` }, ' has been delivered. We hope you love it!'] },
      { small: `If something isn’t right, you can return it within ${returnDays} days of delivery — just reply to this email.` },
    ],
  },
  cancelled: {
    eyebrow: 'Order cancelled',
    subject: (order) => `Your order ${order.id} has been cancelled`,
    heading: 'Your order was cancelled',
    text: (order) => {
      let refund = '';
      if (order.paymentStatus === 'refunded') refund = ' Your payment has been refunded.';
      else if (order.paymentStatus === 'paid') refund = ` Your payment of ${formatPrice(order.totals.total)} will be refunded to your original payment method.`;
      return [
        { p: ['Order ', { b: `#${order.id}` }, ` has been cancelled.${refund}`] },
        { small: 'If you didn’t ask for this or have any questions, just reply to this email.' },
      ];
    },
  },
  payment_received: {
    eyebrow: 'Payment received',
    subject: (order) => `Payment received for order ${order.id}`,
    heading: 'Thank you — payment received',
    text: (order) => [
      {
        p: [
          'We’ve received your ',
          { b: order.payment.label },
          ` payment of ${formatPrice(order.totals.total)} for order `,
          { b: `#${order.id}` },
          '. We’re now preparing it for delivery.',
        ],
      },
    ],
  },
  refunded: {
    eyebrow: 'Refund issued',
    subject: (order) => `Your refund for order ${order.id}`,
    heading: 'Your refund is on its way',
    text: (order) => [
      {
        p: [
          'We’ve refunded ',
          { b: formatPrice(order.totals.total) },
          ' for order ',
          { b: `#${order.id}` },
          ' to your original payment method. It can take a few working days to show in your account.',
        ],
      },
    ],
  },
};

/** To the customer when the admin changes the order (see updateOrder in orderController.js). */
export async function orderUpdateEmail(order, accessKey, kind) {
  const update = UPDATES[kind];
  const link = orderLink(order, accessKey);
  const store = await getStoreDetails();
  const cashDue = update.cash && order.payment.id === 'cod' && order.paymentStatus !== 'paid';
  const email = await renderEmail({
    subject: update.subject(order),
    preheader: `${update.heading} · Order #${order.id}`,
    blocks: [
      { eyebrow: update.eyebrow },
      { heading: update.heading },
      ...update.text(order, store),
      ...(cashDue ? [{ note: ['Cash on Delivery — please keep ', { b: formatPrice(order.totals.total) }, ' ready.'] }] : []),
      { button: 'View your order', url: link },
      { divider: true },
      { items: order.items, totals: order.totals },
    ],
    footer: `You’re receiving this email about your ${BRAND_NAME} order #${order.id}.`,
  });
  return { ...email, to: order.contact.email, link };
}

/* ----------------------------------------------------------------- Account */

/** To a new customer after they sign up. */
export async function welcomeEmail(user) {
  const link = site('/shop');
  const email = await renderEmail({
    subject: `Welcome to ${BRAND_NAME}, ${user.firstName}`,
    preheader: 'Your account is ready.',
    blocks: [
      { eyebrow: 'Welcome' },
      { heading: `Welcome, ${user.firstName}!` },
      { p: 'Your account is ready. You can now save your addresses, see all your orders in one place and check out faster.' },
      { button: 'Start shopping', url: link },
      { small: ['You signed up with ', { b: user.email }, '. If this wasn’t you, please reply to this email.'] },
    ],
    footer: `You’re receiving this email because an account was created at ${BRAND_NAME}.`,
  });
  return { ...email, to: user.email, link };
}

/** The link from "Forgot password?". */
export async function passwordResetEmail(user, link) {
  const email = await renderEmail({
    subject: `Reset your ${BRAND_NAME} password`,
    preheader: 'This link works for 1 hour.',
    blocks: [
      { heading: 'Reset your password' },
      { p: ['Hi ', user.firstName, ' — we received a request to reset the password for ', { b: user.email }, '.'] },
      { button: 'Choose a new password', url: link },
      {
        small:
          'This link works for 1 hour and can only be used once. If you didn’t ask for a new password, you can ignore this email — your password won’t change.',
      },
    ],
    footer: `You’re receiving this email because someone asked to reset the password of your ${BRAND_NAME} account.`,
  });
  return { ...email, to: user.email, link };
}

/** After the password was changed (from the reset link or from My Account). */
export async function passwordChangedEmail(user) {
  const link = site('/forgot-password');
  const email = await renderEmail({
    subject: `Your ${BRAND_NAME} password was changed`,
    preheader: 'You’ve been signed out on your other devices.',
    blocks: [
      { heading: 'Your password was changed' },
      {
        p: [
          'The password for ',
          { b: user.email },
          ` was changed on ${dateTimeFormat.format(new Date())}. You’ve been signed out on your other devices.`,
        ],
      },
      { note: 'If this wasn’t you, reset your password straight away and reply to this email so we can help.' },
      { button: 'Reset my password', url: link },
    ],
    footer: `You’re receiving this security email about your ${BRAND_NAME} account.`,
  });
  return { ...email, to: user.email, link };
}

/* ----------------------------------------------------------------- Contact */

/** To you (NOTIFY_EMAIL) for every Contact message. Replying answers the customer. */
export async function contactAlertEmail(message) {
  const topic = CONTACT_TOPICS.find((item) => item.value === message.topic)?.label ?? message.topic;
  const link = site(`/admin/messages/${message.id}`);
  const email = await renderEmail({
    subject: `New message from ${message.name}: ${topic}`,
    preheader: message.message.slice(0, 120),
    blocks: [
      { eyebrow: 'Contact form' },
      { heading: message.name },
      {
        rows: [
          ['Topic', topic],
          ['Email', message.email],
          ['Phone', message.phone],
          ['Order', message.orderNumber],
        ],
      },
      { note: message.message },
      { button: 'Open in the admin panel', url: link },
      { small: `Reply to this email to answer ${message.name} directly.` },
    ],
    footer: 'Sent to NOTIFY_EMAIL in server/.env.',
  });
  return { ...email, to: env.email.notify, replyTo: message.email, link };
}

/* -------------------------------------------------------------- Newsletter */

function couponText(coupon) {
  let offer = 'free Standard Delivery';
  if (coupon.type === 'percent') offer = `${coupon.value}% off`;
  else if (coupon.type === 'fixed') offer = `${formatPrice(coupon.value)} off`;
  return `${offer}${coupon.minSubtotal > 0 ? ` on orders over ${formatPrice(coupon.minSubtotal)}` : ''}`;
}

/** To a new subscriber. `coupon` (or null) is the welcome code from Admin → Coupons. */
export async function newsletterWelcomeEmail(subscriber, coupon) {
  const unsubscribeUrl = site(`/unsubscribe?token=${subscriber.token}`);
  const link = site('/shop');
  const offer = coupon ? couponText(coupon) : '';
  const email = await renderEmail({
    subject: coupon ? `Welcome to ${BRAND_NAME} — your code for ${offer}` : `Welcome to the ${BRAND_NAME} newsletter`,
    preheader: 'New arrivals, styling ideas and members-only offers.',
    blocks: [
      { eyebrow: 'Newsletter' },
      { heading: 'Thanks for subscribing!' },
      { p: 'You’ll be the first to hear about new arrivals, styling ideas and members-only offers.' },
      ...(coupon
        ? [
            { p: `Here’s your welcome gift for your first order — ${offer}:` },
            { code: coupon.code },
            {
              small: `Enter it in your cart or at checkout. One code per order.${
                coupon.expiresAt ? ` Valid until ${new Date(`${coupon.expiresAt}T12:00:00`).toLocaleDateString('en-US', { dateStyle: 'long' })}.` : ''
              }`,
            },
          ]
        : []),
      { button: 'Shop now', url: link },
    ],
    footer: `You’re receiving this email because ${subscriber.email} subscribed to the ${BRAND_NAME} newsletter.`,
    unsubscribeUrl,
  });
  return { ...email, to: subscriber.email, link: unsubscribeUrl, headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` } };
}

/* ------------------------------------------------------------------- Admin */

/** "Send a test email" in Admin → Settings. */

/** "Send a test email" in Admin → Settings. */
export async function testEmail(to, status) {
  const email = await renderEmail({
    subject: `Test email from your ${BRAND_NAME} store`,
    preheader: 'Your store can send emails.',
    blocks: [
      { eyebrow: 'Test' },
      { heading: 'Emails are working' },
      {
        p: 'If you can read this, your store can send order confirmations, password reset links and newsletter emails.',
      },
      {
        rows: [
          ['Sent from', status.from],
          ['Mail server', status.host],
          [
            'Order & message alerts',
            status.notifyEmail || 'Off (set NOTIFY_EMAIL in server/.env)',
          ],
        ],
      },
    ],
  });

  return { ...email, to };
}

/** Invitation for a new LUXORA supplier account. */
export async function supplierInviteEmail(user, supplier, link) {
  const email = await renderEmail({
    subject: `Your ${BRAND_NAME} Supplier Portal account`,
    preheader: 'Set up your supplier account to get started.',
    blocks: [
      { eyebrow: 'Supplier invitation' },
      { heading: 'Welcome to the LUXORA Supplier Portal' },
      {
        p: [
          'Hi ',
          user.firstName,
          ', your supplier account for ',
          { b: supplier.name },
          ' has been created.',
        ],
      },
      {
        p: 'Set your password to access your purchase orders, deliveries, payments and supplier statement.',
      },
      { button: 'Set up your account', url: link },
      {
        small: 'This link expires in 1 hour and can only be used once. If you were not expecting this invitation, you can ignore this email.',
      },
    ],
    footer: `You are receiving this email because ${supplier.name} was registered as a supplier with ${BRAND_NAME}.`,
  });

  return { ...email, to: user.email, link };
}
