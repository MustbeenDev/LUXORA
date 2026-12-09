
import { useEffect, useState } from 'react';
import { RefreshCw, BookOpen } from 'lucide-react';
import { api } from '../../services/api';

const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0));

export default function AdminGeneralLedger() {
  const [accounts, setAccounts] = useState([]);
  const [accountId, setAccountId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/accounting/accounts')
      .then(response => {
        const list = response.accounts || [];
        setAccounts(list);
        if (list.length) setAccountId(list[0]._id);
      })
      .catch(err => setError(err.message || 'Unable to load accounts.'));
  }, []);

  const loadLedger = async () => {
    if (!accountId) return;
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ accountId, currency: 'USD' });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const response = await api.get(`/admin/accounting/general-ledger?${params}`);
      setData(response);
    } catch (err) {
      setError(err.message || 'Unable to load general ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accountId) loadLedger();
  }, [accountId]);

  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">General Ledger</h1>
          <p className="mt-1 text-sm text-muted">View posted debit and credit activity by account.</p>
        </div>
        <button onClick={loadLedger} className="rounded-xl border border-line bg-card p-2.5"><RefreshCw size={17} /></button>
      </div>

      <div className="grid gap-3 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-muted">Account</label>
          <select value={accountId} onChange={e => setAccountId(e.target.value)} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm">
            {accounts.map(account => <option key={account._id} value={account._id}>{account.code} — {account.name}</option>)}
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
        <button onClick={loadLedger} disabled={!accountId || loading} className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 xl:col-span-4">Apply Filters</button>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Total Debit', summary.totalDebit],
          ['Total Credit', summary.totalCredit],
          ['Closing Balance', summary.closingBalance],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line bg-card p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-3 text-2xl font-semibold text-ink">{money(value)}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="border-b border-line p-5">
          <h2 className="font-semibold text-ink">{data?.account?.name || 'Account Activity'}</h2>
          <p className="mt-1 text-xs text-muted">Currency: {data?.currency || 'USD'}</p>
        </div>
        {loading ? <p className="p-10 text-center text-sm text-muted">Loading ledger...</p> : !data || data.transactions?.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpen className="mx-auto mb-3 text-muted" size={30} />
            <p className="text-sm text-muted">No posted transactions found for this account.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-page text-muted"><tr>{['Date', 'Entry No.', 'Description', 'Source', 'Debit', 'Credit', 'Balance'].map(x => <th key={x} className="px-5 py-4 font-medium">{x}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {data.transactions.map((item, index) => (
                  <tr key={`${item.entryId}-${index}`}>
                    <td className="px-5 py-4 text-muted">{new Date(item.date).toLocaleDateString()}</td>
                    <td className="px-5 py-4 font-medium text-ink">{item.entryNumber}</td>
                    <td className="px-5 py-4 text-ink">{item.description || item.memo || '—'}</td>
                    <td className="px-5 py-4 capitalize text-muted">{item.sourceType?.replaceAll('_', ' ')}</td>
                    <td className="px-5 py-4">{item.debit ? money(item.debit) : '—'}</td>
                    <td className="px-5 py-4">{item.credit ? money(item.credit) : '—'}</td>
                    <td className="px-5 py-4 font-semibold text-ink">{money(item.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
