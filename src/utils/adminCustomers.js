/** Customers for the admin panel: registered accounts + guests who ordered without an account. */
import { countsTowardsSales } from './adminStats';
import { getCustomerName } from './orders';

/**
 * One entry per email address.
 * 👉 Backend: your API can return this list directly.
 */
export function buildCustomers(orders, registered = []) {
  const byEmail = new Map();
  const entryFor = (email) => {
    const key = email.trim().toLowerCase();
    if (!byEmail.has(key)) {
      byEmail.set(key, { email: key, name: '', phone: '', registered: false, joinedAt: null, addresses: [], orders: [] });
    }
    return byEmail.get(key);
  };

  registered.forEach((user) => {
    const customer = entryFor(user.email);
    customer.name = `${user.firstName} ${user.lastName}`.trim();
    customer.phone = user.phone ?? '';
    customer.registered = true;
    customer.joinedAt = user.createdAt;
    customer.addresses = user.addresses ?? [];
  });

  // Orders are newest first, so the first order seen gives the latest name / phone.
  orders.forEach((order) => {
    const customer = entryFor(order.contact.email);
    customer.orders.push(order);
    if (!customer.name) customer.name = getCustomerName(order);
    if (!customer.phone) customer.phone = order.contact.phone;
  });

  return [...byEmail.values()].map((customer) => {
    const orderList = [...customer.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const paid = orderList.filter(countsTowardsSales);
    const totalSpent = paid.reduce((sum, order) => sum + order.totals.total, 0);
    const firstOrderAt = orderList.at(-1)?.createdAt ?? null;
    const dates = [customer.joinedAt, firstOrderAt].filter(Boolean).sort();
    return {
      ...customer,
      orders: orderList,
      orderCount: orderList.length,
      totalSpent,
      averageOrder: paid.length ? totalSpent / paid.length : 0,
      lastOrderAt: orderList[0]?.createdAt ?? null,
      since: dates[0] ?? null,
      city: orderList[0]?.shippingAddress.city ?? customer.addresses[0]?.city ?? '',
    };
  });
}

export const CUSTOMER_TYPES = [
  { value: 'all', label: 'All' },
  { value: 'registered', label: 'Registered' },
  { value: 'guest', label: 'Guests' },
];

export const CUSTOMER_SORTS = [
  { value: 'spent', label: 'Most spent' },
  { value: 'orders', label: 'Most orders' },
  { value: 'recent', label: 'Latest order' },
  { value: 'newest', label: 'Newest customers' },
  { value: 'name', label: 'Name A–Z' },
];

const SORTERS = {
  spent: (a, b) => b.totalSpent - a.totalSpent,
  orders: (a, b) => b.orderCount - a.orderCount || b.totalSpent - a.totalSpent,
  recent: (a, b) => (b.lastOrderAt ?? '').localeCompare(a.lastOrderAt ?? ''),
  newest: (a, b) => (b.since ?? '').localeCompare(a.since ?? ''),
  name: (a, b) => a.name.localeCompare(b.name),
};

export function filterCustomers(customers, { query = '', type = 'all', sort = 'spent' }) {
  const text = query.trim().toLowerCase();
  const digits = text.replace(/\D/g, '');
  return customers
    .filter(
      (customer) =>
        (type === 'all' || (type === 'registered') === customer.registered) &&
        (!text ||
          customer.name.toLowerCase().includes(text) ||
          customer.email.includes(text) ||
          (digits.length >= 4 && customer.phone.replace(/\D/g, '').includes(digits))),
    )
    .sort(SORTERS[sort] ?? SORTERS.spent);
}

/** Link to a customer's page (emails can contain characters that need escaping). */
export const getCustomerPath = (email) => `/admin/customers/${encodeURIComponent(email.toLowerCase())}`;

export const getInitials = (name, email) =>
  (name || email)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

/** CSV text for the customer list. */
export function customersToCsv(customers) {
  const header = ['Name', 'Email', 'Phone', 'Type', 'Orders', 'Total spent', 'Last order', 'City'];
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const rows = customers.map((customer) => [
    customer.name,
    customer.email,
    customer.phone,
    customer.registered ? 'Registered' : 'Guest',
    customer.orderCount,
    customer.totalSpent.toFixed(2),
    customer.lastOrderAt?.slice(0, 10) ?? '',
    customer.city,
  ]);
  return [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');
}