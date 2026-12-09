/**
 * ⚠️ SAMPLE ORDERS for previewing the admin dashboard before real orders exist.
 *    Added with "Load sample orders" on the dashboard, marked `demo: true`, and removed with one click.
 */
import { DELIVERY_METHODS, PAYMENT_METHODS } from '../data/storeOptions.js';
import { finishLabel, getEtaWindow, productFinishes, roundMoney } from './pricing.js';

const CUSTOMERS = [
  ['Ayesha', 'Khan', 'Lahore', 'Punjab'],
  ['Ali', 'Raza', 'Karachi', 'Sindh'],
  ['Fatima', 'Malik', 'Islamabad', 'Islamabad Capital Territory'],
  ['Hamza', 'Siddiqui', 'Rawalpindi', 'Punjab'],
  ['Zainab', 'Ahmed', 'Lahore', 'Punjab'],
  ['Usman', 'Tariq', 'Faisalabad', 'Punjab'],
  ['Maryam', 'Iqbal', 'Karachi', 'Sindh'],
  ['Bilal', 'Hussain', 'Multan', 'Punjab'],
  ['Hira', 'Aslam', 'Peshawar', 'Khyber Pakhtunkhwa'],
  ['Omar', 'Farooq', 'Lahore', 'Punjab'],
  ['Noor', 'Fatima', 'Islamabad', 'Islamabad Capital Territory'],
  ['Saad', 'Qureshi', 'Karachi', 'Sindh'],
];

const STREETS = ['12 Canal View', '45-C Gulberg III', '7 Clifton Block 5', 'House 21, F-7/2', '88 Model Town', '3 DHA Phase 6'];

// Small seeded random generator, so the sample data is the same every time.
function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function statusFor(daysAgo, random) {
  if (daysAgo > 9) return random() < 0.1 ? 'cancelled' : 'delivered';
  if (daysAgo > 6) return 'out_for_delivery';
  if (daysAgo > 3) return 'shipped';
  return 'processing';
}

// Hours after the order was placed that each step usually happens.
const FLOW = [
  ['processing', 2],
  ['shipped', 48],
  ['out_for_delivery', 96],
  ['delivered', 144],
];

function historyFor(status, createdAt, now) {
  const at = (hours) => new Date(Math.min(now, createdAt.getTime() + hours * 3600000));
  if (status === 'cancelled') return [{ status, at: at(20), note: 'Cancelled at customer’s request' }];

  const lastStep = FLOW.findIndex(([step]) => step === status);
  return FLOW.slice(0, lastStep + 1).map(([step, hours]) => ({ status: step, at: at(hours), note: '' }));
}

/** Builds `count` realistic orders spread over the last 45 days (so the dashboard can compare periods). */
export function createSampleOrders(products, rates, count = 32) {
  const random = createRandom(42);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const now = Date.now();
  const inStock = products.filter((product) => product.inStock);
  if (!inStock.length) return [];

  return Array.from({ length: count }, (_, index) => {
    const [firstName, lastName, city, province] = CUSTOMERS[index % CUSTOMERS.length];
    // More orders in recent days than older ones.
    const daysAgo = Math.floor(random() ** 1.4 * 45);
    const createdAt = new Date(now - daysAgo * 24 * 3600000 - Math.floor(random() * 10) * 3600000);

    const lineCount = 1 + Math.floor(random() * 3);
    const lines = new Map();
    for (let i = 0; i < lineCount; i += 1) {
      const product = pick(inStock);
      const current = lines.get(product.id);
      lines.set(product.id, { product, quantity: (current?.quantity ?? 0) + 1 });
    }
    const items = [...lines.values()].map(({ product, quantity }) => {
      const finish = productFinishes(product)[0];
      return { id: product.id, name: product.name, image: product.image, finish, finishLabel: finishLabel(finish), quantity, price: product.price };
    });

    const subtotal = roundMoney(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
    const useCoupon = random() < 0.2;
    const discount = useCoupon ? roundMoney(subtotal * 0.15) : 0;
    const delivery = random() < 0.25 ? DELIVERY_METHODS[1] : DELIVERY_METHODS[0];
    const standardCost = subtotal >= rates.freeOver ? 0 : rates.standardRate;
    const shipping = delivery.id === 'express' ? rates.expressRate : standardCost;

    const paymentRoll = random();
    let paymentId = 'cod';
    if (paymentRoll < 0.45) paymentId = 'card';
    else if (paymentRoll < 0.62) paymentId = 'jazzcash';
    else if (paymentRoll < 0.75) paymentId = 'easypaisa';
    const method = PAYMENT_METHODS.find((item) => item.id === paymentId);
    const isWallet = paymentId === 'jazzcash' || paymentId === 'easypaisa';

    let status = statusFor(daysAgo, random);
    if (isWallet && daysAgo === 0 && random() < 0.6) status = 'pending_payment';
    const history = status === 'pending_payment' ? [] : historyFor(status, createdAt, now);

    let paymentStatus = 'unpaid';
    if (paymentId === 'card' || (isWallet && status !== 'pending_payment')) paymentStatus = 'paid';
    if (paymentId === 'cod' && status === 'delivered') paymentStatus = 'paid';
    if (status === 'cancelled' && paymentStatus === 'paid') paymentStatus = 'refunded';

    const phone = `03${String(10 + index).padStart(2, '0')}${String(1000000 + index * 7919).slice(-7)}`;

    return {
      id: `LX-${8000000 + index * 1373}`,
      demo: true,
      createdAt,
      contact: { email: `${firstName}.${lastName}@example.com`.toLowerCase(), phone },
      shippingAddress: { firstName, lastName, address: pick(STREETS), apartment: '', city, province, postalCode: '', country: 'Pakistan' },
      notes: '',
      delivery: { id: delivery.id, label: delivery.label, eta: getEtaWindow(delivery.days, createdAt), cost: shipping },
      payment: {
        id: method.id,
        label: method.label,
        cardBrand: paymentId === 'card' ? pick(['Visa', 'Mastercard', 'UnionPay']) : null,
        cardLast4: paymentId === 'card' ? String(1000 + Math.floor(random() * 9000)) : null,
        walletNumber: isWallet ? `${phone.slice(0, 4)}-${phone.slice(4)}` : null,
      },
      items,
      totals: { subtotal, discount, couponCode: useCoupon ? 'WELCOME15' : null, shipping, total: roundMoney(subtotal - discount + shipping) },
      status,
      paymentStatus,
      history,
    };
  });
}