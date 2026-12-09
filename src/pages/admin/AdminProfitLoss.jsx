
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { api } from '../../services/api';

const money = (value, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(Number(value || 0));

export default function AdminProfitLoss() {
  const [report, setReport] = useState(null);
  const [currency, setCurrency] = useState('USD');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({ currency });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const response = await api.get(
        `/admin/accounting/profit-loss?${params.toString()}`
      );

      setReport(response);
    } catch (err) {
      setError(err.message || 'Unable to load Profit & Loss report.');
    } finally {
      setLoading(false);
    }
  }, [currency, startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const revenueAccounts = (report?.accounts || []).filter(
    (account) => account.type === 'revenue'
  );

  const expenseAccounts = (report?.accounts || []).filter(
    (account) => account.type === 'expense'
  );

  const netProfit = Number(report?.netProfit || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profit & Loss</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review revenue, expenses and business profitability.
          </p>
        </div>

        <button
          onClick={loadReport}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border bg-white p-4 md:grid-cols-3">
        <label className="text-sm text-gray-600">
          Currency
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="mt-1 w-full rounded-lg border p-2 text-gray-900"
          >
            <option value="USD">USD</option>
            <option value="PKR">PKR</option>
          </select>
        </label>

        <label className="text-sm text-gray-600">
          Start Date
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 w-full rounded-lg border p-2 text-gray-900"
          />
        </label>

        <label className="text-sm text-gray-600">
          End Date
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            min={startDate || undefined}
            className="mt-1 w-full rounded-lg border p-2 text-gray-900"
          />
        </label>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && !report ? (
        <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
          Loading report...
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SummaryCard
              title="Total Revenue"
              value={money(report.revenue, currency)}
              icon={<TrendingUp size={20} />}
            />
            <SummaryCard
              title="Total Expenses"
              value={money(report.expenses, currency)}
              icon={<TrendingDown size={20} />}
            />
            <SummaryCard
              title={netProfit >= 0 ? 'Net Profit' : 'Net Loss'}
              value={money(Math.abs(netProfit), currency)}
              icon={<Wallet size={20} />}
              highlight
            />
          </div>

          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="border-b p-4">
              <h2 className="font-semibold text-gray-900">
                Profit & Loss Statement
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Currency: {currency} · {report.entriesIncluded || 0} posted journal entries included
              </p>
            </div>

            <div className="p-4">
              <h3 className="mb-3 font-semibold text-gray-800">Revenue</h3>
              {revenueAccounts.length ? revenueAccounts.map((account) => (
                <AccountRow
                  key={account.id || account.code}
                  account={account}
                  currency={currency}
                />
              )) : <EmptyRow />}

              <div className="mt-3 flex justify-between border-t py-3 font-semibold">
                <span>Total Revenue</span>
                <span>{money(report.revenue, currency)}</span>
              </div>

              <h3 className="mb-3 mt-6 font-semibold text-gray-800">Expenses</h3>
              {expenseAccounts.length ? expenseAccounts.map((account) => (
                <AccountRow
                  key={account.id || account.code}
                  account={account}
                  currency={currency}
                />
              )) : <EmptyRow />}

              <div className="mt-3 flex justify-between border-t py-3 font-semibold">
                <span>Total Expenses</span>
                <span>{money(report.expenses, currency)}</span>
              </div>

              <div className="mt-4 flex justify-between rounded-lg bg-gray-50 p-4 font-bold">
                <span>{netProfit >= 0 ? 'Net Profit' : 'Net Loss'}</span>
                <span className={netProfit >= 0 ? 'text-green-700' : 'text-red-700'}>
                  {money(Math.abs(netProfit), currency)}
                </span>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
          No report available.
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon, highlight }) {
  return (
    <div className={`rounded-xl border bg-white p-5 ${highlight ? 'border-gray-300' : ''}`}>
      <div className="flex items-center justify-between text-sm text-gray-500">
        {title}
        {icon}
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function AccountRow({ account, currency }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b py-3 text-sm">
      <div>
        <span className="mr-2 text-gray-400">{account.code}</span>
        <span className="font-medium text-gray-800">{account.name}</span>
      </div>
      <span className="font-medium text-gray-900">
        {money(account.balance, currency)}
      </span>
    </div>
  );
}

function EmptyRow() {
  return (
    <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
      No posted transactions found.
    </p>
  );
}
