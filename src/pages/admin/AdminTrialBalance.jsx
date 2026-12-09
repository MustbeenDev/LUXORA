
import { useEffect, useState } from 'react';
import { RefreshCw, Scale } from 'lucide-react';
import { api } from '../../services/api';

const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0));

export default function AdminTrialBalance() {
  const [data, setData] = useState(null);
  const [currency, setCurrency] = useState('USD');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadReport = async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ currency });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const response = await api.get(`/admin/accounting/trial-balance?${params}`);
      setData(response);
    } catch (err) {
      setError(err.message || 'Unable to generate trial balance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadReport(); }, []);

  const totals = data?.totals || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Trial Balance</h1>
          <p className="mt-1 text-sm text-muted">Review debit and credit balances across accounts.</p>
        </div>
        <button onClick={loadReport} className="rounded-xl border border-line bg-card p-2.5"><RefreshCw size={17} /></button>
      </div>

      <div className="grid gap-3 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-muted">Currency</label>
          <select value={currency} onChange={e => setCurrency(e.target.value)} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm">
            <option value="USD">USD</option>
            <option value="PKR">PKR</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Start Date</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">End Date</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm" />
        </div>
        <button onClick={loadReport} disabled={loading} className="self-end rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Generate Report</button>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-sm text-muted">Total Debits</p>
          <p className="mt-3 text-2xl font-semibold text-ink">{money(totals.debit)}</p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-sm text-muted">Total Credits</p>
          <p className="mt-3 text-2xl font-semibold text-ink">{money(totals.credit)}</p>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="text-sm text-muted">Difference</p>
          <p className="mt-3 text-2xl font-semibold text-ink">{money(Math.abs(Number(totals.debit || 0) - Number(totals.credit || 0)))}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <div>
            <h2 className="font-semibold text-ink">Trial Balance Report</h2>
            <p className="mt-1 text-xs text-muted">{data?.entriesIncluded ?? 0} posted journal entries included</p>
          </div>
          {data && (
            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${totals.balanced ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {totals.balanced ? 'Balanced' : 'Out of Balance'}
            </span>
          )}
        </div>
        {loading ? <p className="p-10 text-center text-sm text-muted">Generating report...</p> : !data || data.rows?.length === 0 ? (
          <div className="p-10 text-center">
            <Scale className="mx-auto mb-3 text-muted" size={30} />
            <p className="text-sm text-muted">No account balances found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-page text-muted">
                <tr>{['Code', 'Account', 'Type', 'Debit Balance', 'Credit Balance'].map(x => <th key={x} className="px-5 py-4 font-medium">{x}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.rows.map(row => (
                  <tr key={row.accountId}>
                    <td className="px-5 py-4 font-mono text-ink">{row.code}</td>
                    <td className="px-5 py-4 font-medium text-ink">{row.name}</td>
                    <td className="px-5 py-4 capitalize text-muted">{row.type}</td>
                    <td className="px-5 py-4">{row.balanceDebit ? money(row.balanceDebit) : '—'}</td>
                    <td className="px-5 py-4">{row.balanceCredit ? money(row.balanceCredit) : '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-line bg-page font-semibold text-ink">
                <tr>
                  <td colSpan="3" className="px-5 py-4">Totals</td>
                  <td className="px-5 py-4">{money(totals.debit)}</td>
                  <td className="px-5 py-4">{money(totals.credit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
