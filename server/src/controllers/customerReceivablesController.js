import Order from '../models/Order.js';
import Payment from '../models/Payment.js';

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export async function getCustomerReceivables(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const search = String(req.query.search || '').trim().toLowerCase();

  const orders = await Order.find()
    .select('id contact shippingAddress payment totals paymentStatus status createdAt updatedAt')
    .sort({ createdAt: -1 })
    .lean();

  const orderIds = orders.map((order) => order.id).filter(Boolean);

  const paidPayments = await Payment.find({
    orderId: { $in: orderIds },
    status: 'paid',
  })
    .select('orderId amount')
    .lean();

  const paidByOrder = paidPayments.reduce((result, payment) => {
    const orderId = String(payment.orderId || '');
    result[orderId] = roundMoney(
      (result[orderId] || 0) + Number(payment.amount || 0),
    );
    return result;
  }, {});

  const outstanding = orders
    .map((order) => {
      const status = String(order.status || '').toLowerCase();
      let paymentStatus = String(order.paymentStatus || '').toLowerCase();

      if (!paymentStatus) {
        if (order.payment?.id === 'card') paymentStatus = 'paid';
        else if (order.payment?.id === 'cod' && status === 'delivered') paymentStatus = 'paid';
        else paymentStatus = 'unpaid';
      }

      if (
        ['cancelled', 'canceled', 'refunded'].includes(status) ||
        ['paid', 'refunded'].includes(paymentStatus)
      ) {
        return null;
      }

      const totalAmount = roundMoney(Number(order.totals?.total || 0));
      const amountPaid = roundMoney(
        Math.min(paidByOrder[order.id] || 0, totalAmount),
      );
      const balanceDue = roundMoney(Math.max(totalAmount - amountPaid, 0));

      if (balanceDue <= 0) return null;

      const address = order.shippingAddress || {};
      const customerName = [address.firstName, address.lastName]
        .filter(Boolean)
        .join(' ')
        .trim() || 'Customer';

      return {
        _id: order._id,
        orderNumber: order.id,
        customerName,
        customerEmail: order.contact?.email || '',
        totalAmount,
        amountPaid,
        balanceDue,
        paymentStatus,
        status: order.status || 'pending_payment',
        createdAt: order.createdAt,
      };
    })
    .filter(Boolean)
    .filter((order) => {
      if (!search) return true;
      return [order.orderNumber, order.customerName, order.customerEmail]
        .some((value) =>
          String(value || '').toLowerCase().includes(search),
        );
    });

    const totalReceivables = roundMoney(
      outstanding.reduce((sum, order) => sum + order.balanceDue, 0),
    );

    const totalPaid = roundMoney(
      outstanding.reduce((sum, order) => sum + order.amountPaid, 0),
    );

  const startIndex = (page - 1) * limit;

  res.json({
    summary: {
      totalReceivables,
      totalPaid,
      outstandingOrders: outstanding.length,
    },
    orders: outstanding.slice(startIndex, startIndex + limit),
    pagination: {
      page,
      limit,
      total: outstanding.length,
      totalPages: Math.ceil(outstanding.length / limit),
    },
  });
}
