
import Order from '../models/Order.js';

export async function listTransactions(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const search = String(req.query.search || '').trim().toLowerCase();
  const statusFilter = String(req.query.status || '').trim().toLowerCase();
  const methodFilter = String(req.query.method || '').trim().toLowerCase();

  // One transaction summary per order. Stripe verification and payment
  // status continue to be controlled by the existing webhook/order flow.
  const orders = await Order.find()
    .select(
      'id contact shippingAddress payment totals paymentStatus paidAt status createdAt updatedAt',
    )
    .sort({ createdAt: -1 })
    .lean();

  const transactions = orders
    .map((order) => {
      const payment = order.payment || {};
      const customerName = [
        order.shippingAddress?.firstName,
        order.shippingAddress?.lastName,
      ]
        .filter(Boolean)
        .join(' ');

      return {
        _id: order._id,
        orderId: order.id,
        customerName: customerName || 'Customer',
        customerEmail: order.contact?.email || '',
        method: payment.id || 'unknown',
        methodLabel: payment.label || payment.id || 'Unknown',
        transactionId: payment.transactionId || '',
        amount: Number(order.totals?.total || 0),
        paymentStatus: order.paymentStatus || 'unpaid',
        orderStatus: order.status || '',
        paidAt: order.paidAt || null,
        createdAt: order.createdAt,
      };
    })
    .filter((item) => {
      const cancelledUnpaid =
        item.orderStatus === 'cancelled' &&
        item.paymentStatus === 'unpaid';

      if (cancelledUnpaid) return false;

      const matchesSearch =
        !search ||
        [
          item.orderId,
          item.customerName,
          item.customerEmail,
          item.transactionId,
        ].some((value) =>
          String(value || '').toLowerCase().includes(search),
        );

      const matchesStatus =
        !statusFilter || item.paymentStatus.toLowerCase() === statusFilter;

      const matchesMethod =
        !methodFilter || item.method.toLowerCase() === methodFilter;

      return matchesSearch && matchesStatus && matchesMethod;
    });

  const summary = transactions.reduce(
    (result, item) => {
      if (item.paymentStatus === 'paid') {
        result.totalReceived += item.amount;
        result.paidCount += 1;
      } else if (item.paymentStatus === 'unpaid') {
        result.totalPending += item.amount;
        result.pendingCount += 1;
      } else if (item.paymentStatus === 'refunded') {
        result.totalRefunded += item.amount;
        result.refundedCount += 1;
      }

      return result;
    },
    {
      totalReceived: 0,
      totalPending: 0,
      totalRefunded: 0,
      paidCount: 0,
      pendingCount: 0,
      refundedCount: 0,
    },
  );

  const startIndex = (page - 1) * limit;

  res.json({
    summary,
    transactions: transactions.slice(startIndex, startIndex + limit),
    pagination: {
      page,
      limit,
      total: transactions.length,
      totalPages: Math.ceil(transactions.length / limit),
    },
  });
}
