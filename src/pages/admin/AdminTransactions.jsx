import { useEffect, useState } from 'react';
import {
  CreditCard,
  Wallet,
  Clock,
  RotateCcw,
  Search,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';
import { Link } from 'react-router';
import { api } from '../../services/api';

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

const statusStyle = {
  paid: 'bg-green-100 text-green-700',
  unpaid: 'bg-amber-100 text-amber-700',
  refunded: 'bg-purple-100 text-purple-700',
};

function SummaryCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{title}</p>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <h2 className="mt-4 text-2xl font-semibold text-ink">
        {money(value)}
      </h2>
    </div>
  );
}

export default function AdminTransactions() {
  const [data, setData] = useState({
    summary: {},
    transactions: [],
    pagination: {},
  });

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        search,
        status,
        method,
      });
      const response = await api.get(`/admin/transactions?${params}`);

      setData(response);
    } catch (err) {
      setError(err.message || 'Unable to load transactions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [page, search, status, method]);

  const summary = data.summary || {};
  const transactions = data.transactions || [];
  const pagination = data.pagination || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            Payments & Transactions
          </h1>
          <p className="mt-1 text-sm text-muted">
            Monitor customer payments and transaction records.
          </p>
        </div>

        <button
          onClick={fetchTransactions}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm text-ink hover:bg-page"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Received"
          value={summary.totalReceived}
          icon={CreditCard}
          color="bg-green-100 text-green-700"
        />
        <SummaryCard
          title="Pending Payments"
          value={summary.totalPending}
          icon={Clock}
          color="bg-amber-100 text-amber-700"
        />
        <SummaryCard
          title="Total Refunded"
          value={summary.totalRefunded}
          icon={RotateCcw}
          color="bg-purple-100 text-purple-700"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Paid Transactions', summary.paidCount],
          ['Pending Transactions', summary.pendingCount],
          ['Refunded Transactions', summary.refundedCount],
        ].map(([title, value]) => (
          <div
            key={title}
            className="rounded-2xl border border-line bg-card p-4"
          >
            <p className="text-sm text-muted">{title}</p>
            <p className="mt-2 text-xl font-semibold text-ink">
              {value || 0}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-card">
        <div className="flex flex-col justify-between gap-4 border-b border-line p-5 xl:flex-row xl:items-center">
          <div>
            <h2 className="font-semibold text-ink">
              Transaction History
            </h2>
            <p className="mt-1 text-sm text-muted">
              Payment records linked to customer orders.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search transaction..."
                className="w-full rounded-xl border border-line bg-page py-2.5 pl-9 pr-3 text-sm outline-none sm:w-52"
              />
            </div>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-line bg-page px-3 py-2.5 text-sm outline-none"
            >
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Pending</option>
              <option value="refunded">Refunded</option>
            </select>

            <select
              value={method}
              onChange={(e) => {
                setMethod(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-line bg-page px-3 py-2.5 text-sm outline-none"
            >
              <option value="">All Methods</option>
              <option value="card">Card / Stripe</option>
              <option value="cod">Cash on Delivery</option>
              <option value="bank">Bank Transfer</option>
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">Easypaisa</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-muted">
            Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center">
            <Wallet className="mx-auto mb-3 text-muted" size={32} />
            <p className="font-medium text-ink">
              No transactions found
            </p>
            <p className="mt-1 text-sm text-muted">
              Transactions will appear here when orders are placed.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-page text-muted">
                  <tr>
                    <th className="px-5 py-4 font-medium">Order</th>
                    <th className="px-5 py-4 font-medium">Customer</th>
                    <th className="px-5 py-4 font-medium">Payment Method</th>
                    <th className="px-5 py-4 font-medium">Transaction ID</th>
                    <th className="px-5 py-4 font-medium">Amount</th>
                    <th className="px-5 py-4 font-medium">Date</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {transactions.map((item) => (
                    <tr key={item._id} className="hover:bg-page/70">
                      <td className="px-5 py-4 font-medium text-ink">
                        #{item.orderId}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">
                          {item.customerName}
                        </p>
                        <p className="text-xs text-muted">
                          {item.customerEmail}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {item.methodLabel}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-muted">
                        {item.transactionId || '—'}
                      </td>
                      <td className="px-5 py-4 font-semibold text-ink">
                        {money(item.amount)}
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {item.paidAt
                          ? new Date(item.paidAt).toLocaleDateString()
                          : new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                            statusStyle[item.paymentStatus] ||
                            'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {item.paymentStatus}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          to="/admin/orders"
                          className="inline-flex items-center gap-1 font-medium text-olive hover:underline"
                        >
                          View Order <ArrowUpRight size={15} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-line p-5">
              <p className="text-sm text-muted">
                Page {pagination.page || 1} of {pagination.totalPages || 1}
                {' '}· {pagination.total || 0} records
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-line px-4 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={page >= (pagination.totalPages || 1)}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-line px-4 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
