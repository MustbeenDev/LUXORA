import { useEffect, useState } from 'react';
import { BookOpen, Plus, RefreshCw, PlayCircle } from 'lucide-react';
import { api } from '../../services/api';

const TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'];

export default function AdminChartOfAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '', name: '', type: 'asset', normalBalance: 'debit', description: '',
  });
  const [opening, setOpening] = useState({
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    currency: 'USD',
  });

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/admin/accounting/accounts');
      setAccounts(response.accounts || []);
    } catch (err) {
      setError(err.message || 'Unable to load accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAccounts(); }, []);

  const initialize = async () => {
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const response = await api.post('/admin/accounting/setup', {});
      setMessage(response.message || 'Default accounts initialized.');
      await loadAccounts();
    } catch (err) {
      setError(err.message || 'Setup failed.');
    } finally {
      setSaving(false);
    }
  };

  const createAccount = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      setMessage('');
      await api.post('/admin/accounting/accounts', form);
      setForm({ code: '', name: '', type: 'asset', normalBalance: 'debit', description: '' });
      setMessage('Account created successfully.');
      await loadAccounts();
    } catch (err) {
      setError(err.message || 'Unable to create account.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (account) => {
    try {
      setError('');
      await api.patch(`/admin/accounting/accounts/${account._id}/status`, {
        isActive: !account.isActive,
      });
      await loadAccounts();
    } catch (err) {
      setError(err.message || 'Unable to update account.');
    }
  };

  const recordOpeningInventory = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const response = await api.post('/admin/accounting/setup/opening-inventory', opening);
      setMessage(response.message || 'Opening inventory recorded.');
      setOpening((current) => ({ ...current, amount: '' }));
    } catch (err) {
      setError(err.message || 'Unable to record opening inventory.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Chart of Accounts</h1>
          <p className="mt-1 text-sm text-muted">Manage the accounts used in your accounting ledger.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={initialize} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
            <PlayCircle size={16} /> Initialize Defaults
          </button>
          <button onClick={loadAccounts} className="rounded-xl border border-line bg-card p-2.5 text-ink">
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <form onSubmit={createAccount} className="grid gap-3 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2 xl:grid-cols-6">
        <div className="xl:col-span-1">
          <label className="mb-1 block text-xs text-muted">Account Code</label>
          <input required value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="1100" className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm" />
        </div>
        <div className="xl:col-span-2">
          <label className="mb-1 block text-xs text-muted">Account Name</label>
          <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Accounts Receivable" className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value, normalBalance: ['asset', 'expense'].includes(e.target.value) ? 'debit' : 'credit' })} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm">
            {TYPES.map(type => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Normal Balance</label>
          <select value={form.normalBalance} onChange={e => setForm({ ...form, normalBalance: e.target.value })} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm">
            <option value="debit">Debit</option>
            <option value="credit">Credit</option>
          </select>
        </div>
        <div className="flex items-end">
          <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            <Plus size={16} /> Add Account
          </button>
        </div>
        <div className="sm:col-span-2 xl:col-span-6">
          <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description (optional)" className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm" />
        </div>
      </form>

      <form onSubmit={recordOpeningInventory} className="grid gap-3 rounded-2xl border border-line bg-card p-5 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-muted">Opening Inventory Amount</label>
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={opening.amount}
            onChange={(event) => setOpening({ ...opening, amount: event.target.value })}
            placeholder="Enter the manually verified amount"
            className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">Date</label>
          <input
            required
            type="date"
            value={opening.date}
            onChange={(event) => setOpening({ ...opening, date: event.target.value })}
            className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm"
          />
        </div>
        <div className="flex items-end">
          <button disabled={saving} className="w-full rounded-lg bg-olive px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            Record Opening Inventory
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="border-b border-line p-5">
          <h2 className="font-semibold text-ink">Account List ({accounts.length})</h2>
        </div>
        {loading ? <p className="p-10 text-center text-sm text-muted">Loading accounts...</p> :
          accounts.length === 0 ? (
            <div className="p-10 text-center">
              <BookOpen className="mx-auto mb-3 text-muted" size={30} />
              <p className="font-medium text-ink">No accounts found</p>
              <p className="mt-1 text-sm text-muted">Initialize the default chart of accounts to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-page text-muted">
                  <tr>
                    {['Code', 'Account Name', 'Type', 'Normal Balance', 'Status', 'Action'].map(x => <th key={x} className="px-5 py-4 font-medium">{x}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {accounts.map(account => (
                    <tr key={account._id} className="hover:bg-page/60">
                      <td className="px-5 py-4 font-mono text-ink">{account.code}</td>
                      <td className="px-5 py-4 font-medium text-ink">{account.name}</td>
                      <td className="px-5 py-4 capitalize text-muted">{account.type}</td>
                      <td className="px-5 py-4 capitalize text-muted">{account.normalBalance}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs ${account.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{account.isActive ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td className="px-5 py-4">
                        <button onClick={() => toggleStatus(account)} className="text-xs font-semibold text-olive hover:underline">{account.isActive ? 'Deactivate' : 'Activate'}</button>
                      </td>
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
