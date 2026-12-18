
import { api } from './api';

const KEYS_STORAGE = 'luxora:order-keys';
const MAX_KEYS = 50;

function readKeys() {
  try {
    return JSON.parse(window.localStorage.getItem(KEYS_STORAGE)) ?? {};
  } catch {
    return {};
  }
}

function rememberKey(orderId, key) {
  try {
    const keys = Object.entries({
      ...readKeys(),
      [orderId]: key,
    }).slice(-MAX_KEYS);

    window.localStorage.setItem(
      KEYS_STORAGE,
      JSON.stringify(Object.fromEntries(keys)),
    );
  } catch {
    // The order can still be accessed through the account or Track Order.
  }
}

export function getOrderAccessKey(orderId) {
  return readKeys()[orderId] ?? null;
}

function prepareCheckoutRequest(request) {
  return {
    ...request,
    items: (request.items || []).map((item) => ({
      ...item,
      listingId: item.listingId ?? item.sellerListingId ?? undefined,
    })),
  };
}

export async function placeOrder(request) {
  const checkoutRequest = prepareCheckoutRequest(request);

  const { order, accessKey, payment } = await api.post(
    '/orders',
    checkoutRequest,
  );

  rememberKey(order.id, accessKey);

  return {
    order,
    payment: payment ?? null,
  };
}

export async function startPayment(orderId) {
  const { payment } = await api.post(
    `/orders/${encodeURIComponent(orderId)}/pay`,
    {
      key: readKeys()[orderId],
    },
  );

  return payment;
}

export async function fetchOrder(orderId, linkKey = null) {
  const key =
    (linkKey && /^[a-f0-9]{48}$/.test(linkKey) ? linkKey : null) ??
    readKeys()[orderId];

  const { order } = await api.get(
    `/orders/${encodeURIComponent(orderId)}${
      key ? `?key=${key}` : ''
    }`,
  );

  if (key && key !== readKeys()[orderId]) {
    rememberKey(order.id, key);
  }

  return order;
}

export async function trackOrder(orderNumber, contact) {
  const { order } = await api.post('/orders/track', {
    orderNumber,
    contact,
  });

  return order;
}

export async function fetchMyOrders() {
  const { orders } = await api.get('/account/orders');
  return orders;
}

export async function fetchAllOrders() {
  const { orders } = await api.get('/admin/orders');
  return orders;
}

export async function updateOrder(orderId, changes) {
  const { order, sellerOrder, email } = await api.patch(
    `/admin/orders/${encodeURIComponent(orderId)}`,
    changes,
  );

  return {
    order: order ?? null,
    sellerOrder: sellerOrder ?? null,
    email: email ?? null,
  };
}

export async function addSampleOrders() {
  const { orders } = await api.post('/admin/orders/samples');
  return orders;
}

export async function removeSampleOrders() {
  await api.delete('/admin/orders/samples');
}
