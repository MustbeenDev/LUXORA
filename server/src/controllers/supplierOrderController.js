/**
 * Supplier order tracking and analytics. Every query is scoped to the signed-in
 * supplier (req.supplier._id), so a supplier never sees another supplier's orders.
 *
 * Two kinds of information, kept clearly apart:
 *
 * 1. Orders placed WITH the supplier (Purchase records) — the supplier's own sales.
 *    The direct buyer is either LUXORA (platform purchase) or a Store Owner. For Store
 *    Owner purchases the supplier sees that store's business contact details, because
 *    the supplier has to deliver to them.
 *
 * 2. Marketplace demand — how often customers buy the catalog products this supplier
 *    supplies. A marketplace sale is NOT treated as a sale by the supplier (the Store
 *    Owner may have bought the stock elsewhere). Final-customer details are hidden
 *    unless a platform admin allows a limited level in Marketplace Settings.
 *
 *   GET   /api/supplier/orders
 *   GET   /api/supplier/orders/:id
 *   PATCH /api/supplier/orders/:id/fulfillment
 *   GET   /api/supplier/analytics/products   (product-wise + buyer-wise)
 *   GET   /api/supplier/analytics/monthly
 *   GET   /api/supplier/marketplace-demand
 */
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Purchase from '../models/Purchase.js';
import SupplierProduct from '../models/SupplierProduct.js';
import { ApiError } from '../utils/ApiError.js';
import { text } from '../utils/validate.js';
import { escapeRegex, getMarketplaceSettings, roundMoney } from '../services/marketplaceService.js';

const FULFILLMENT_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

/** Supplier may move an order: pending → processing → shipped (delivered is confirmed by the buyer). */
const SUPPLIER_FLOW = {
  pending: ['processing', 'shipped'],
  processing: ['shipped'],
};

function dateRange(query) {
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;
  if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
    throw new ApiError(400, 'Please choose valid dates.');
  }
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = from;
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
}

/** Fulfilment status for older purchases created before fulfilment tracking existed. */
function effectiveFulfillment(purchase) {
  if (purchase.status === 'cancelled') return 'cancelled';
  if (purchase.status === 'received') return 'delivered';
  return purchase.fulfillmentStatus || 'pending';
}

function buyerInfo(purchase) {
  if (purchase.buyerType === 'store_owner') {
    const contact = purchase.buyerContact || {};
    return {
      type: 'store_owner',
      label: 'Store Owner',
      name: contact.storeName || purchase.buyerName || 'Store Owner',
      contactName: contact.contactName || '',
      email: contact.email || '',
      phone: contact.phone || '',
      address: contact.address || '',
      city: contact.city || '',
      country: contact.country || '',
    };
  }
  return { type: 'platform', label: 'LUXORA (platform)', name: 'LUXORA Marketplace' };
}

/**
 * Who a purchase came from, as a stable key:
 *   'platform'         LUXORA's own purchases
 *   '<user id>'        one Store Owner (the same key works as ?buyer= on the orders list)
 */
function buyerKeyOf(purchase) {
  if (purchase.buyerType === 'store_owner') {
    return purchase.buyer ? String(purchase.buyer) : `name:${purchase.buyerContact?.storeName || purchase.buyerName || 'store'}`;
  }
  return 'platform';
}

function buyerLabelOf(purchase) {
  return purchase.buyerType === 'store_owner'
    ? purchase.buyerContact?.storeName || purchase.buyerName || 'Store Owner'
    : 'LUXORA Marketplace';
}

/**
 * Buyer-wise summary of a supplier's (non-cancelled) purchases: who orders, how often,
 * how many units, for how much and which products. Only the direct buyer is shown —
 * LUXORA or the Store Owner's business details — never a marketplace customer.
 */
export function summarizeBuyers(purchases) {
  const buyers = new Map();

  for (const purchase of purchases) {
    const key = buyerKeyOf(purchase);
    let row = buyers.get(key);
    if (!row) {
      const contact = purchase.buyerContact || {};
      const storeOwner = purchase.buyerType === 'store_owner';
      row = {
        key,
        filter: storeOwner ? (purchase.buyer ? String(purchase.buyer) : '') : 'platform',
        type: storeOwner ? 'store_owner' : 'platform',
        name: buyerLabelOf(purchase),
        contactName: storeOwner ? contact.contactName || '' : '',
        city: storeOwner ? contact.city || '' : '',
        country: storeOwner ? contact.country || '' : '',
        orders: 0,
        units: 0,
        value: 0,
        lastOrderedAt: null,
        products: new Map(),
      };
      buyers.set(key, row);
    }

    row.orders += 1;
    row.value += Number(purchase.total || 0);
    const when = purchase.orderDate ? new Date(purchase.orderDate) : null;
    if (when && (!row.lastOrderedAt || when > row.lastOrderedAt)) row.lastOrderedAt = when;

    for (const item of purchase.items || []) {
      const quantity = Number(item.quantity || 0);
      row.units += quantity;
      const productKey = item.supplierProduct ? String(item.supplierProduct) : `cat:${item.productId}`;
      const product = row.products.get(productKey) || { name: item.productName, quantity: 0 };
      product.quantity += quantity;
      row.products.set(productKey, product);
    }
  }

  return [...buyers.values()]
    .map(({ products, ...row }) => ({
      ...row,
      value: roundMoney(row.value),
      productCount: products.size,
      products: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 3),
    }))
    .sort((a, b) => b.units - a.units || b.value - a.value || a.name.localeCompare(b.name));
}

function toSupplierOrder(purchase, { detail = false } = {}) {
  const plain = purchase.toObject ? purchase.toObject() : purchase;
  const items = (plain.items || []).map((item) => ({
    productName: item.productName,
    productImage: item.productImage,
    sku: item.sku || '',
    productId: item.productId,
    supplierProduct: item.supplierProduct ? String(item.supplierProduct) : null,
    quantity: item.quantity,
    receivedQuantity: item.receivedQuantity,
    unitPrice: item.unitCost,
    lineTotal: item.lineTotal,
  }));

  const row = {
    id: String(plain._id),
    orderNumber: plain.purchaseNumber,
    orderDate: plain.orderDate || plain.createdAt,
    expectedDate: plain.expectedDate,
    buyer: buyerInfo(plain),
    items,
    itemCount: items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    total: plain.total,
    amountPaid: plain.amountPaid,
    balanceDue: plain.balanceDue,
    paymentStatus: plain.paymentStatus,
    fulfillmentStatus: effectiveFulfillment(plain),
    status: plain.status,
    canUpdate: (SUPPLIER_FLOW[effectiveFulfillment(plain)] || []).length > 0,
    nextStatuses: SUPPLIER_FLOW[effectiveFulfillment(plain)] || [],
  };

  if (detail) {
    row.fulfillmentHistory = plain.fulfillmentHistory || [];
    row.payments = (plain.payments || []).map((payment) => ({
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      paidAt: payment.paidAt,
      referenceNumber: payment.referenceNumber,
    }));
    row.shippingCost = plain.shippingCost;
    row.otherCost = plain.otherCost;
    row.subtotal = plain.subtotal;
    row.receivedAt = plain.receivedAt;
  }

  return row;
}

function fulfillmentFilter(status) {
  if (status === 'cancelled') return { status: 'cancelled' };
  if (status === 'delivered') return { $or: [{ fulfillmentStatus: 'delivered' }, { status: 'received' }] };
  if (status === 'pending') {
    return {
      status: { $nin: ['cancelled', 'received'] },
      $or: [{ fulfillmentStatus: 'pending' }, { fulfillmentStatus: { $exists: false } }, { fulfillmentStatus: null }],
    };
  }
  return { fulfillmentStatus: status, status: { $nin: ['cancelled', 'received'] } };
}

/** GET /api/supplier/orders?status=&buyerType=&buyer=&product=&search=&from=&to=&page=&limit= */
export async function getMySupplierOrders(req, res) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
  const and = [{ supplier: req.supplier._id }];

  if (FULFILLMENT_STATUSES.includes(req.query.status)) and.push(fulfillmentFilter(req.query.status));
  if (['platform', 'store_owner'].includes(req.query.buyerType)) {
    and.push(req.query.buyerType === 'platform'
      ? { $or: [{ buyerType: 'platform' }, { buyerType: { $exists: false } }, { buyerType: null }] }
      : { buyerType: 'store_owner' });
  }
  // One buyer: 'platform' (LUXORA) or a Store Owner's id (from the analytics buyer list).
  if (req.query.buyer) {
    if (req.query.buyer === 'platform') {
      and.push({ $or: [{ buyerType: 'platform' }, { buyerType: { $exists: false } }, { buyerType: null }] });
    } else if (mongoose.isValidObjectId(req.query.buyer)) {
      and.push({ buyerType: 'store_owner', buyer: new mongoose.Types.ObjectId(String(req.query.buyer)) });
    } else {
      throw new ApiError(400, 'Invalid buyer.');
    }
  }
  if (req.query.product) {
    if (!mongoose.isValidObjectId(req.query.product)) throw new ApiError(400, 'Invalid product.');
    and.push({ 'items.supplierProduct': new mongoose.Types.ObjectId(String(req.query.product)) });
  }
  const range = dateRange(req.query);
  if (range) and.push({ orderDate: range });
  if (text(req.query.search)) {
    const term = escapeRegex(text(req.query.search).slice(0, 60));
    and.push({
      $or: [
        { purchaseNumber: { $regex: term, $options: 'i' } },
        { 'items.productName': { $regex: term, $options: 'i' } },
        { 'items.sku': { $regex: term, $options: 'i' } },
        { buyerName: { $regex: term, $options: 'i' } },
      ],
    });
  }

  const filter = { $and: and };
  const [purchases, total] = await Promise.all([
    Purchase.find(filter).sort({ orderDate: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Purchase.countDocuments(filter),
  ]);

  res.json({
    orders: purchases.map((purchase) => toSupplierOrder(purchase)),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

async function findOwnOrder(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Order not found.');
  const purchase = await Purchase.findOne({ _id: req.params.id, supplier: req.supplier._id });
  if (!purchase) throw new ApiError(404, 'Order not found.');
  return purchase;
}

/** GET /api/supplier/orders/:id */
export async function getMySupplierOrder(req, res) {
  const purchase = await findOwnOrder(req);
  res.json({ order: toSupplierOrder(purchase, { detail: true }) });
}

/** PATCH /api/supplier/orders/:id/fulfillment  { status: 'processing' | 'shipped', note? } */
export async function updateMySupplierOrderFulfillment(req, res) {
  const purchase = await findOwnOrder(req);
  const status = text(req.body.status);
  const note = text(req.body.note).slice(0, 300);
  const current = effectiveFulfillment(purchase);
  const allowed = SUPPLIER_FLOW[current] || [];

  if (!allowed.includes(status)) {
    throw new ApiError(
      400,
      allowed.length
        ? `This order can move from “${current}” to: ${allowed.join(', ')}.`
        : `This order is ${current} and can’t be changed by the supplier.`,
    );
  }

  // Conditional update so a simultaneous cancel by the buyer wins cleanly.
  const updated = await Purchase.findOneAndUpdate(
    {
      _id: purchase._id,
      supplier: req.supplier._id,
      status: { $nin: ['cancelled', 'received'] },
      $or: [{ fulfillmentStatus: current }, ...(current === 'pending' ? [{ fulfillmentStatus: { $exists: false } }] : [])],
    },
    {
      $set: { fulfillmentStatus: status },
      $push: { fulfillmentHistory: { status, at: new Date(), note, by: 'supplier' } },
    },
    { new: true },
  );

  if (!updated) throw new ApiError(409, 'This order changed meanwhile. Please refresh.');

  res.json({ order: toSupplierOrder(updated, { detail: true }), message: `Order marked as ${status}.` });
}

/** GET /api/supplier/analytics/products?from=&to= — product-wise order analytics. */
export async function getMyProductAnalytics(req, res) {
  const supplierId = req.supplier._id;
  const range = dateRange(req.query);
  const match = { supplier: supplierId, status: { $ne: 'cancelled' } };
  if (range) match.orderDate = range;

  const [products, purchases] = await Promise.all([
    SupplierProduct.find({ supplier: supplierId }).select('name sku images status availableQuantity unitPrice category').lean(),
    Purchase.find(match).select('purchaseNumber orderDate items total buyerType buyer buyerName buyerContact').lean(),
  ]);

  const stats = new Map();
  const keyFor = (item) => (item.supplierProduct ? `sp:${item.supplierProduct}` : `cat:${item.productId}`);

  for (const product of products) {
    stats.set(`sp:${product._id}`, {
      key: `sp:${product._id}`,
      supplierProductId: String(product._id),
      name: product.name,
      sku: product.sku,
      image: product.images?.[0] || '',
      status: product.status,
      availableQuantity: product.availableQuantity,
      unitPrice: product.unitPrice,
      timesOrdered: 0,
      quantityOrdered: 0,
      orderValue: 0,
      lastOrderedAt: null,
      buyers: new Map(),
      recentOrders: [],
    });
  }

  for (const purchase of purchases) {
    for (const item of purchase.items || []) {
      const key = keyFor(item);
      if (!stats.has(key)) {
        // Older platform purchases recorded against a catalog product only.
        stats.set(key, {
          key,
          supplierProductId: null,
          name: item.productName,
          sku: item.sku || '',
          image: item.productImage || '',
          status: 'catalog',
          availableQuantity: null,
          unitPrice: item.unitCost,
          timesOrdered: 0,
          quantityOrdered: 0,
          orderValue: 0,
          lastOrderedAt: null,
          buyers: new Map(),
          recentOrders: [],
        });
      }
      const row = stats.get(key);
      row.timesOrdered += 1;
      row.quantityOrdered += Number(item.quantity || 0);
      row.orderValue += Number(item.lineTotal || 0);
      const when = purchase.orderDate ? new Date(purchase.orderDate) : null;
      if (when && (!row.lastOrderedAt || when > row.lastOrderedAt)) row.lastOrderedAt = when;
      const buyerKey = buyerKeyOf(purchase);
      const buyer = row.buyers.get(buyerKey) || {
        key: buyerKey,
        type: purchase.buyerType === 'store_owner' ? 'store_owner' : 'platform',
        name: buyerLabelOf(purchase),
        orders: 0,
        quantity: 0,
      };
      buyer.orders += 1;
      buyer.quantity += Number(item.quantity || 0);
      row.buyers.set(buyerKey, buyer);
      row.recentOrders.push({ orderNumber: purchase.purchaseNumber, orderDate: purchase.orderDate, quantity: item.quantity });
    }
  }

  const totalUnits = [...stats.values()].reduce((sum, row) => sum + row.quantityOrdered, 0);

  const rows = [...stats.values()]
    .map(({ buyers, recentOrders, ...row }) => ({
      ...row,
      orderValue: roundMoney(row.orderValue),
      uniqueBuyers: buyers.size,
      // Who ordered this product most (by units).
      topBuyers: [...buyers.values()].sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name)).slice(0, 3),
      // This product's share of all units ordered from the supplier (0–100).
      demandShare: totalUnits ? Math.round((row.quantityOrdered / totalUnits) * 1000) / 10 : 0,
      recentOrders: recentOrders.sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate)).slice(0, 5),
    }))
    .sort((a, b) => b.quantityOrdered - a.quantityOrdered || b.timesOrdered - a.timesOrdered || a.name.localeCompare(b.name));

  // Rank 1 = most units ordered. Products without orders get no rank.
  let rank = 0;
  for (const row of rows) row.demandRank = row.timesOrdered > 0 ? (rank += 1) : null;

  const buyers = summarizeBuyers(purchases);

  res.json({
    products: rows,
    topProducts: rows.filter((row) => row.timesOrdered > 0).slice(0, 5),
    noOrderProducts: rows.filter((row) => row.timesOrdered === 0),
    buyers,
    totals: {
      products: rows.length,
      buyers: buyers.length,
      orderedProducts: rows.filter((row) => row.timesOrdered > 0).length,
      quantityOrdered: rows.reduce((sum, row) => sum + row.quantityOrdered, 0),
      orderValue: roundMoney(rows.reduce((sum, row) => sum + row.orderValue, 0)),
    },
  });
}

/** GET /api/supplier/analytics/monthly?months=12 */
export async function getMyMonthlyStats(req, res) {
  const months = Math.min(24, Math.max(1, Number.parseInt(req.query.months, 10) || 12));
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - (months - 1));

  const purchases = await Purchase.find({
    supplier: req.supplier._id,
    status: { $ne: 'cancelled' },
    orderDate: { $gte: start },
  })
    .select('orderDate items total')
    .lean();

  const buckets = new Map();
  for (let i = 0; i < months; i += 1) {
    const date = new Date(start);
    date.setMonth(start.getMonth() + i);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    buckets.set(key, { month: key, orders: 0, quantity: 0, value: 0 });
  }

  for (const purchase of purchases) {
    const date = new Date(purchase.orderDate);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.quantity += (purchase.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    bucket.value = roundMoney(bucket.value + Number(purchase.total || 0));
  }

  res.json({ months: [...buckets.values()] });
}

/**
 * GET /api/supplier/marketplace-demand?from=&to=
 * Customer demand in the LUXORA shop for catalog products this supplier supplies.
 */
export async function getMyMarketplaceDemand(req, res) {
  const supplierId = req.supplier._id;
  const settings = await getMarketplaceSettings();
  const visibility = settings.supplierCustomerVisibility;

  const supplyProducts = await SupplierProduct.find({ supplier: supplierId, catalogProduct: { $ne: null } })
    .select('name sku catalogProduct')
    .lean();

  const catalogIds = [...new Set(supplyProducts.map((product) => String(product.catalogProduct)))];
  if (!catalogIds.length) {
    return res.json({ visibility, products: [], recent: [], totals: { orders: 0, units: 0 } });
  }

  const catalog = await Product.find({ _id: { $in: catalogIds } }).select('id name image').lean();
  const byNumericId = new Map(catalog.map((product) => [product.id, product]));
  const numericIds = catalog.map((product) => product.id);

  const filter = {
    demo: { $ne: true },
    status: { $ne: 'cancelled' },
    'items.id': { $in: numericIds },
  };
  const range = dateRange(req.query);
  if (range) filter.createdAt = range;

  const orders = await Order.find(filter)
    .select('id createdAt status items shippingAddress')
    .sort({ createdAt: -1 })
    .limit(2000)
    .lean();

  const perProduct = new Map(catalog.map((product) => [product.id, {
    catalogProductId: product.id,
    name: product.name,
    image: product.image,
    orders: 0,
    units: 0,
    lastOrderedAt: null,
  }]));

  const recent = [];

  for (const order of orders) {
    const counted = new Set();
    for (const item of order.items || []) {
      if (!byNumericId.has(item.id)) continue;
      const row = perProduct.get(item.id);
      row.units += Number(item.quantity || 0);
      if (!counted.has(item.id)) {
        row.orders += 1;
        counted.add(item.id);
      }
      if (!row.lastOrderedAt || new Date(order.createdAt) > row.lastOrderedAt) row.lastOrderedAt = new Date(order.createdAt);

      if (recent.length < 50) {
        const entry = {
          orderNumber: order.id,
          orderDate: order.createdAt,
          status: order.status,
          product: item.name,
          quantity: item.quantity,
          soldBy: item.sellerName || (item.sellerId ? 'Marketplace Seller' : 'LUXORA'),
        };
        // Final-customer data only as far as the platform allows (never email/phone/payment).
        if (visibility === 'city' || visibility === 'shipping') {
          entry.customer = { city: order.shippingAddress?.city || '', country: order.shippingAddress?.country || '' };
        }
        if (visibility === 'shipping') {
          const address = order.shippingAddress || {};
          entry.customer = {
            ...entry.customer,
            name: [address.firstName, address.lastName].filter(Boolean).join(' '),
            address: [address.address, address.apartment].filter(Boolean).join(', '),
            province: address.province || '',
            postalCode: address.postalCode || '',
          };
        }
        recent.push(entry);
      }
    }
  }

  const products = [...perProduct.values()].sort((a, b) => b.units - a.units);

  res.json({
    visibility,
    products,
    recent,
    totals: {
      orders: orders.length,
      units: products.reduce((sum, product) => sum + product.units, 0),
    },
  });
}