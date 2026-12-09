import { useEffect, useState } from 'react';
import {
  Wallet,
  CreditCard,
  ShoppingBag,
  Search,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../services/api';

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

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
        {value}
      </h2>
    </div>
  );
}

export default function AdminCustomerReceivables() {
  const [data, setData] = useState({
    summary: {},
    orders: [],
    pagination: {},
  });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReceivables = async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        search,
      });
      const response = await api.get(`/admin/customer-receivables?${params}`);

      setData(response);
    } catch (err) {
      setError(err.message || 'Unable to load customer receivables.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceivables();
  }, [page, search]);

  const summary = data.summary || {};
  const orders = data.orders || [];
  const pagination = data.pagination || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            Customer Receivables
          </h1>
          <p className="mt-1 text-sm text-muted">
            Track outstanding customer balances and unpaid orders.
          </p>
        </div>

        <button
          onClick={fetchReceivables}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink hover:bg-page"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Receivables"
          value={money(summary.totalReceivables)}
          icon={Wallet}
          color="bg-amber-100 text-amber-700"
        />
        <SummaryCard
          title="Amount Already Paid"
          value={money(summary.totalPaid)}
          icon={CreditCard}
          color="bg-green-100 text-green-700"
        />
        <SummaryCard
          title="Outstanding Orders"
          value={summary.outstandingOrders || 0}
          icon={ShoppingBag}
          color="bg-blue-100 text-blue-700"
        />
      </div>

      <div className="rounded-2xl border border-line bg-card">
        <div className="flex flex-col justify-between gap-4 border-b border-line p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-ink">
              Outstanding Customer Orders
            </h2>
            <p className="mt-1 text-sm text-muted">
              Orders with a remaining balance
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search order or customer..."
              className="w-full rounded-xl border border-line bg-page py-2.5 pl-10 pr-3 text-sm text-ink outline-none focus:border-olive"
            />
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-muted">
            Loading customer receivables...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center">
            <AlertCircle
              className="mx-auto mb-3 text-muted"
              size={32}
            />
            <p className="font-medium text-ink">
              No outstanding receivables found
            </p>
            <p className="mt-1 text-sm text-muted">
              There are currently no orders with an outstanding balance.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-page text-muted">
                  <tr>
                    <th className="px-5 py-4 font-medium">Order</th>
                    <th className="px-5 py-4 font-medium">Customer</th>
                    <th className="px-5 py-4 font-medium">Total</th>
                    <th className="px-5 py-4 font-medium">Paid</th>
                    <th className="px-5 py-4 font-medium">Balance Due</th>
                    <th className="px-5 py-4 font-medium">Order Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {orders.map((order) => (
                    <tr key={order._id} className="hover:bg-page/70">
                      <td className="px-5 py-4 font-medium text-ink">
                        {order.orderNumber || order._id}
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {order.customerName ||
                          order.shippingAddress?.name ||
                          order.user?.name ||
                          'Customer'}
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {money(order.totalAmount || order.total)}
                      </td>
                      <td className="px-5 py-4 text-green-700">
                        {money(order.amountPaid)}
                      </td>
                      <td className="px-5 py-4 font-semibold text-red-600">
                        {money(order.balanceDue)}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium capitalize text-amber-700">
                          {order.status || 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-line p-5 sm:flex-row sm:items-center">
              <p className="text-sm text-muted">
                Page {pagination.page || 1} of {pagination.totalPages || 1}
                {' '}· {pagination.total || 0} orders
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-line px-4 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={page >= (pagination.totalPages || 1)}
                  onClick={() => setPage((current) => current + 1)}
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
