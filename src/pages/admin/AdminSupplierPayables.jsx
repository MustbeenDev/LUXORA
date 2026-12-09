import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Wallet,
  CreditCard,
  FileText,
  Search,
  RefreshCw,
  ArrowUpRight,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../services/api';

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

const statusStyles = {
  unpaid: 'bg-red-100 text-red-700',
  partial: 'bg-amber-100 text-amber-700',
  paid: 'bg-green-100 text-green-700',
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
        {value}
      </h2>
    </div>
  );
}

export default function AdminSupplierPayables() {
  const [data, setData] = useState({
    summary: {},
    purchases: [],
    pagination: {},
  });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPayables = async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        search,
      });
      const response = await api.get(`/admin/supplier-payables?${params}`);

      setData(response);
    } catch (err) {
      setError(err.message || 'Unable to load supplier payables.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayables();
  }, [page, search]);

  const summary = data.summary || {};
  const purchases = data.purchases || [];
  const pagination = data.pagination || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            Supplier Payables
          </h1>
          <p className="mt-1 text-sm text-muted">
            Track outstanding supplier payments and purchase balances.
          </p>
        </div>

        <button
          onClick={fetchPayables}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink hover:bg-page"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Payables"
          value={money(summary.totalPayables)}
          icon={Wallet}
          color="bg-amber-100 text-amber-700"
        />
        <SummaryCard
          title="Paid Amount"
          value={money(summary.totalPaid)}
          icon={CreditCard}
          color="bg-green-100 text-green-700"
        />
        <SummaryCard
          title="Outstanding Purchases"
          value={summary.outstandingPurchases || 0}
          icon={FileText}
          color="bg-blue-100 text-blue-700"
        />
        <SummaryCard
          title="Unpaid Purchases"
          value={summary.unpaidPurchases || 0}
          icon={AlertCircle}
          color="bg-red-100 text-red-700"
        />
      </div>

      <div className="rounded-2xl border border-line bg-card">
        <div className="flex flex-col justify-between gap-4 border-b border-line p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-ink">
              Outstanding Purchases
            </h2>
            <p className="mt-1 text-sm text-muted">
              Purchases with remaining supplier balances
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
              placeholder="Search supplier or purchase..."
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
            Loading supplier payables...
          </div>
        ) : purchases.length === 0 ? (
          <div className="p-10 text-center">
            <Wallet className="mx-auto mb-3 text-muted" size={32} />
            <p className="font-medium text-ink">
              No outstanding payables found
            </p>
            <p className="mt-1 text-sm text-muted">
              All supplier purchases are currently paid.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-page text-muted">
                  <tr>
                    <th className="px-5 py-4 font-medium">Purchase</th>
                    <th className="px-5 py-4 font-medium">Supplier</th>
                    <th className="px-5 py-4 font-medium">Total</th>
                    <th className="px-5 py-4 font-medium">Paid</th>
                    <th className="px-5 py-4 font-medium">Balance Due</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {purchases.map((purchase) => (
                    <tr key={purchase._id} className="hover:bg-page/70">
                      <td className="px-5 py-4 font-medium text-ink">
                        {purchase.purchaseNumber || 'N/A'}
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {purchase.supplierName}
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {money(purchase.totalAmount)}
                      </td>
                      <td className="px-5 py-4 text-green-700">
                        {money(purchase.amountPaid)}
                      </td>
                      <td className="px-5 py-4 font-semibold text-red-600">
                        {money(purchase.balanceDue)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                            statusStyles[purchase.paymentStatus] ||
                            'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {purchase.paymentStatus || 'unknown'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          to="/admin/purchases"
                          className="inline-flex items-center gap-1 font-medium text-olive hover:underline"
                        >
                          Manage <ArrowUpRight size={15} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-line p-5 sm:flex-row sm:items-center">
              <p className="text-sm text-muted">
                Page {pagination.page || 1} of {pagination.totalPages || 1}
                {' '}· {pagination.total || 0} purchases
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
