/**
 * Store Owner earnings, computed from real order and payout records.
 *
 *   grossSales      item subtotal of all non-cancelled, non-refunded sub-orders
 *   commission      platform commission on those sub-orders
 *   clearedEarnings earnings on orders that are delivered AND paid (owed to the Store Owner)
 *   pendingEarnings earnings on orders that are still in progress
 *   paidOut         payouts already recorded by the platform
 *   balance         clearedEarnings − paidOut (negative = the Store Owner was overpaid,
 *                   e.g. after a refund)
 */
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import SellerPayout from '../models/SellerPayout.js';
import { roundMoney, sameId } from './marketplaceService.js';

export async function getSellerEarnings(sellerId) {
  const sellerObjectId = new mongoose.Types.ObjectId(String(sellerId));

  const [orders, payoutTotals] = await Promise.all([
    Order.find({ 'sellerOrders.sellerId': sellerObjectId, demo: { $ne: true } })
      .select('id status paymentStatus sellerOrders createdAt')
      .lean(),
    SellerPayout.aggregate([
      { $match: { seller: sellerObjectId } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
  ]);

  const summary = {
    grossSales: 0,
    commission: 0,
    clearedEarnings: 0,
    pendingEarnings: 0,
    refundedSales: 0,
    cancelledSales: 0,
    paidOut: roundMoney(payoutTotals[0]?.total || 0),
    payoutCount: payoutTotals[0]?.count || 0,
    clearedOrders: 0,
    pendingOrders: 0,
  };

  for (const order of orders) {
    const sub = (order.sellerOrders || []).find((so) => sameId(so.sellerId, sellerObjectId));
    if (!sub) continue;

    const total = Number(sub.totals?.total || 0);
    const earnings = Number(sub.sellerEarnings ?? total);
    const commission = Number(sub.commissionAmount || 0);

    if (order.status === 'cancelled' || sub.status === 'cancelled') {
      summary.cancelledSales += total;
      continue;
    }

    if (order.paymentStatus === 'refunded') {
      summary.refundedSales += total;
      continue;
    }

    summary.grossSales += total;
    summary.commission += commission;

    if (order.status === 'delivered' && order.paymentStatus === 'paid') {
      summary.clearedEarnings += earnings;
      summary.clearedOrders += 1;
    } else {
      summary.pendingEarnings += earnings;
      summary.pendingOrders += 1;
    }
  }

  for (const key of ['grossSales', 'commission', 'clearedEarnings', 'pendingEarnings', 'refundedSales', 'cancelledSales']) {
    summary[key] = roundMoney(summary[key]);
  }

  summary.balance = roundMoney(summary.clearedEarnings - summary.paidOut);
  return summary;
}
