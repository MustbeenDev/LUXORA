
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Scale, Wallet, Landmark } from 'lucide-react';
import { api } from '../../services/api';

const money = (value, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(Number(value || 0));

export default function AdminBalanceSheet() {
  const [report, setReport] = useState(null);
  const [currency, setCurrency] = useState('USD');
  const [asOfDate, setAsOfDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({ currency });
      if (asOfDate) params.set('asOfDate', asOfDate);

      const response = await api.get(
        `/admin/accounting/balance-sheet?${params.toString()}`
      );

      setReport(response);
    } catch (err) {
      setError(err.message || 'Unable to load Balance Sheet.');
    } finally {
      setLoading(false);
    }
  }, [currency, asOfDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const accounts = report?.accounts || [];
  const assets = accounts.filter((a) => a.type === 'asset');
  const liabilities = accounts.filter((a) => a.type === 'liability');
  const equity = accounts.filter((a) => a.type === 'equity');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Balance Sheet</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review assets, liabilities and owner's equity.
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

      <div className="grid grid-cols-1 gap-3 rounded-xl border bg-white p-4 md:grid-cols-2">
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
          As of Date
          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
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
          Loading balance sheet...
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SummaryCard
              title="Total Assets"
              value={money(report.assets, currency)}
              icon={<Wallet size={20} />}
            />
            <SummaryCard
              title="Total Liabilities"
              value={money(report.liabilities, currency)}
              icon={<Landmark size={20} />}
            />
            <SummaryCard
              title="Total Equity"
              value={money(report.totalEquity, currency)}
              icon={<Scale size={20} />}
            />
          </div>

          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Balance Sheet Report
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Currency: {currency} · {report.entriesIncluded || 0} posted journal entries included
                </p>
              </div>

              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                report.isBalanced
                  ? 'bg-green-100 text-green-700'
                  : 'bg-red-100 text-red-700'
              }`}>
                {report.isBalanced ? 'Balanced' : 'Not Balanced'}
              </span>
            </div>

            <div className="space-y-6 p-4">
              <AccountSection
                title="Assets"
                accounts={assets}
                total={report.assets}
                currency={currency}
              />

              <AccountSection
                title="Liabilities"
                accounts={liabilities}
                total={report.liabilities}
                currency={currency}
              />

              <AccountSection
                title="Equity"
                accounts={equity}
                total={report.equity}
                currency={currency}
              />

              <div className="space-y-3 rounded-lg bg-gray-50 p-4">
                <div className="flex justify-between gap-3 text-sm">
                  <span>Current Earnings</span>
                  <strong>{money(report.currentEarnings, currency)}</strong>
                </div>
                <div className="flex justify-between gap-3 text-sm">
                  <span>Total Equity (including current earnings)</span>
                  <strong>{money(report.totalEquity, currency)}</strong>
                </div>
                <div className="flex justify-between gap-3 border-t pt-3 font-bold">
                  <span>Total Liabilities & Equity</span>
                  <span>{money(report.totalLiabilitiesAndEquity, currency)}</span>
                </div>
                <div className="flex justify-between gap-3 border-t pt-3 text-sm">
                  <span>Difference</span>
                  <strong>{money(report.difference, currency)}</strong>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
          No balance sheet available.
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon }) {
  return (
    <div className="rounded-xl border bg-white p-5">
      <div className="flex items-center justify-between text-sm text-gray-500">
        {title}
        {icon}
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function AccountSection({ title, accounts, total, currency }) {
  return (
    <section>
      <h3 className="mb-3 font-semibold text-gray-800">{title}</h3>

      {accounts.length ? (
        <div className="divide-y">
          {accounts.map((account) => (
            <div
              key={account.id || account.code}
              className="flex items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <span className="mr-2 text-gray-400">{account.code}</span>
                <span className="font-medium text-gray-800">{account.name}</span>
              </div>
              <span className="font-medium text-gray-900">
                {money(account.balance, currency)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
          No posted transactions found.
        </p>
      )}

      <div className="mt-2 flex justify-between border-t py-3 font-semibold">
        <span>Total {title}</span>
        <span>{money(total, currency)}</span>
      </div>
    </section>
  );
}
