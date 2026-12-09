/** Numbers for the admin dashboard and order list. */
import { ORDER_STATUSES, getCustomerName, getOrderStatusId } from './orders';

const DAY = 24 * 3600000;

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

/** Cancelled orders don't count towards sales. */
export const countsTowardsSales = (order) => getOrderStatusId(order) !== 'cancelled';

const sumRevenue = (orders) =>
  orders.filter(countsTowardsSales).reduce((sum, order) => sum + order.totals.total, 0);

/** % change, or null when there is nothing to compare with. */
const percentChange = (current, previous) => (previous ? ((current - previous) / previous) * 100 : null);

/**
 * Revenue, orders, average order value and customers for the last `days` days,
 * each compared with the `days` before that.
 */
export function getKpis(orders, registeredCustomers = [], days = 30, now = Date.now()) {
  const age = (order) => now - new Date(order.createdAt).getTime();
  const current = orders.filter((order) => age(order) < days * DAY);
  const previous = orders.filter((order) => age(order) >= days * DAY && age(order) < 2 * days * DAY);

  const revenue = sumRevenue(current);
  const previousRevenue = sumRevenue(previous);
  const orderCount = current.filter(countsTowardsSales).length;
  const previousCount = previous.filter(countsTowardsSales).length;
  const average = orderCount ? revenue / orderCount : 0;
  const previousAverage = previousCount ? previousRevenue / previousCount : 0;

  // A customer = anyone who ordered or registered. "New" = first seen in this period.
  const firstSeen = new Map();
  const see = (email, date) => {
    const key = email.toLowerCase();
    const time = new Date(date).getTime();
    if (!firstSeen.has(key) || time < firstSeen.get(key)) firstSeen.set(key, time);
  };
  orders.forEach((order) => see(order.contact.email, order.createdAt));
  registeredCustomers.forEach((customer) => see(customer.email, customer.createdAt));
  const newCustomers = [...firstSeen.values()].filter((time) => now - time < days * DAY).length;

  return {
    revenue: { value: revenue, change: percentChange(revenue, previousRevenue) },
    orders: { value: orderCount, change: percentChange(orderCount, previousCount) },
    average: { value: average, change: percentChange(average, previousAverage) },
    customers: { value: firstSeen.size, new: newCustomers },
  };
}

/** Sales per day for the last `days` days, oldest first. */
export function getDailySales(orders, days = 14, now = new Date()) {
  const today = startOfDay(now);
  const series = Array.from({ length: days }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - 1 - index));
    return { date, revenue: 0, orders: 0 };
  });

  orders.filter(countsTowardsSales).forEach((order) => {
    const day = series.find((item) => item.date.getTime() === startOfDay(order.createdAt).getTime());
    if (day) {
      day.revenue += order.totals.total;
      day.orders += 1;
    }
  });
  return series;
}

/** [{ id, label, tone, count }] for every status. */
export const getStatusCounts = (orders) =>
  ORDER_STATUSES.map((status) => ({
    ...status,
    count: orders.filter((order) => getOrderStatusId(order) === status.id).length,
  }));

/** Best-selling products by units sold. */
export function getTopProducts(orders, limit = 5) {
  const totals = new Map();
  orders.filter(countsTowardsSales).forEach((order) => {
    order.items.forEach((item) => {
      const entry = totals.get(item.id) ?? { id: item.id, name: item.name, image: item.image, units: 0, revenue: 0 };
      entry.units += item.quantity;
      entry.revenue += item.price * item.quantity;
      totals.set(item.id, entry);
    });
  });
  return [...totals.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, limit);
}

/** Search by order number, customer name, email or phone. */
export function matchesOrderSearch(order, query) {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  const digits = text.replace(/\D/g, '');
  return (
    order.id.toLowerCase().includes(text.replace(/^#/, '')) ||
    getCustomerName(order).toLowerCase().includes(text) ||
    order.contact.email.toLowerCase().includes(text) ||
    (digits.length >= 4 && order.contact.phone.replace(/\D/g, '').includes(digits))
  );
}

export const ORDER_SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'total-high', label: 'Total: high to low' },
  { value: 'total-low', label: 'Total: low to high' },
];

export function sortOrders(orders, sort) {
  const list = [...orders];
  if (sort === 'oldest') return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (sort === 'total-high') return list.sort((a, b) => b.totals.total - a.totals.total);
  if (sort === 'total-low') return list.sort((a, b) => a.totals.total - b.totals.total);
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** CSV text for a list of orders (opens in Excel / Google Sheets). */
export function ordersToCsv(orders) {
  const header = ['Order', 'Date', 'Customer', 'Email', 'Phone', 'City', 'Items', 'Payment', 'Total', 'Status'];
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const rows = orders.map((order) => [
    order.id,
    order.createdAt.slice(0, 10),
    getCustomerName(order),
    order.contact.email,
    order.contact.phone,
    order.shippingAddress.city,
    order.items.reduce((sum, item) => sum + item.quantity, 0),
    order.payment.label,
    order.totals.total.toFixed(2),
    ORDER_STATUSES.find((status) => status.id === getOrderStatusId(order)).label,
  ]);
  return [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');
}