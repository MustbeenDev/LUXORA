import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Send } from 'lucide-react';
import { api } from '../../services/api';

const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0));
const emptyLine = () => ({ account: '', description: '', debit: '', credit: '' });

export default function AdminJournalEntries() {
  const [accounts, setAccounts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), memo: '', currency: 'USD', lines: [emptyLine(), emptyLine()] });

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const [accountResponse, entryResponse] = await Promise.all([
        api.get('/admin/accounting/accounts'),
        api.get('/admin/accounting/journal-entries'),
      ]);
      setAccounts((accountResponse.accounts || []).filter(a => a.isActive));
      setEntries(entryResponse.entries || []);
    } catch (err) {
      setError(err.message || 'Unable to load journal entries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const updateLine = (index, key, value) => {
    setForm(current => ({
      ...current,
      lines: current.lines.map((line, i) => i === index ? { ...line, [key]: value, ...(key === 'debit' ? { credit: '' } : key === 'credit' ? { debit: '' } : {}) } : line),
    }));
  };

  const totals = form.lines.reduce((sum, line) => ({
    debit: sum.debit + Number(line.debit || 0),
    credit: sum.credit + Number(line.credit || 0),
  }), { debit: 0, credit: 0 });

  const createEntry = async event => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const response = await api.post('/admin/accounting/journal-entries', {
        ...form,
        lines: form.lines.map(line => ({
          ...line,
          debit: Number(line.debit || 0),
          credit: Number(line.credit || 0),
        })),
      });
      const generatedNumber = response?.entry?.entryNumber;
      setMessage(
        generatedNumber
          ? `Journal entry ${generatedNumber} saved as draft.`
          : 'Journal entry saved as draft.'
      );
      setForm({ date: new Date().toISOString().slice(0, 10), memo: '', currency: 'USD', lines: [emptyLine(), emptyLine()] });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to create journal entry.');
    } finally {
      setSaving(false);
    }
  };

  const postEntry = async id => {
    if (!window.confirm('Post this journal entry? Posted entries should not be edited.')) return;
    try {
      setError('');
      await api.patch(`/admin/accounting/journal-entries/${id}/post`, {});
      setMessage('Journal entry posted successfully.');
      await load();
    } catch (err) {
      setError(err.message || 'Unable to post journal entry.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Journal Entries</h1>
          <p className="mt-1 text-sm text-muted">Create balanced debit and credit records.</p>
        </div>
        <button onClick={load} className="rounded-xl border border-line bg-card p-2.5"><RefreshCw size={17} /></button>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <form onSubmit={createEntry} className="space-y-4 rounded-2xl border border-line bg-card p-5">
        <h2 className="font-semibold text-ink">New Journal Entry</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-muted">Date</label>
            <input required type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">Currency</label>
            <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm">
              <option value="USD">USD</option>
              <option value="PKR">PKR</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">Memo</label>
            <input value={form.memo} onChange={e => setForm({ ...form, memo: e.target.value })} placeholder="Entry description" className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm" />
          </div>
        </div>

        <div className="space-y-3">
          {form.lines.map((line, index) => (
            <div key={index} className="grid gap-2 rounded-xl bg-page p-3 sm:grid-cols-2 xl:grid-cols-5">
              <select required value={line.account} onChange={e => updateLine(index, 'account', e.target.value)} className="rounded-lg border border-line bg-card px-3 py-2.5 text-sm xl:col-span-2">
                <option value="">Select account</option>
                {accounts.map(account => <option key={account._id} value={account._id}>{account.code} — {account.name}</option>)}
              </select>
              <input value={line.description} onChange={e => updateLine(index, 'description', e.target.value)} placeholder="Line description" className="rounded-lg border border-line bg-card px-3 py-2.5 text-sm" />
              <input type="number" min="0" step="0.01" value={line.debit} onChange={e => updateLine(index, 'debit', e.target.value)} placeholder="Debit" className="rounded-lg border border-line bg-card px-3 py-2.5 text-sm" />
              <input type="number" min="0" step="0.01" value={line.credit} onChange={e => updateLine(index, 'credit', e.target.value)} placeholder="Credit" className="rounded-lg border border-line bg-card px-3 py-2.5 text-sm" />
              {form.lines.length > 2 && <button type="button" onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })} className="text-left text-xs text-red-600 xl:col-span-5">Remove line</button>}
            </div>
          ))}
          <button type="button" onClick={() => setForm({ ...form, lines: [...form.lines, emptyLine()] })} className="inline-flex items-center gap-2 text-sm font-semibold text-olive"><Plus size={16} /> Add Line</button>
        </div>

        <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-sm">
          <div className="flex gap-5">
            <span>Debit: <strong>{money(totals.debit)}</strong></span>
            <span>Credit: <strong>{money(totals.credit)}</strong></span>
          </div>
          <span className={Math.abs(totals.debit - totals.credit) < 0.001 && totals.debit > 0 ? 'font-semibold text-green-700' : 'font-semibold text-amber-700'}>
            {Math.abs(totals.debit - totals.credit) < 0.001 && totals.debit > 0 ? 'Balanced' : 'Not balanced'}
          </span>
        </div>
        <button disabled={saving || accounts.length === 0} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {saving ? 'Saving...' : 'Save as Draft'}
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="border-b border-line p-5"><h2 className="font-semibold text-ink">Journal History</h2></div>
        {loading ? <p className="p-8 text-center text-sm text-muted">Loading entries...</p> : entries.length === 0 ? <p className="p-8 text-center text-sm text-muted">No journal entries found.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-page text-muted"><tr>{['Entry', 'Date', 'Memo', 'Debit', 'Credit', 'Status', 'Action'].map(x => <th key={x} className="px-5 py-4 font-medium">{x}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {entries.map(entry => (
                  <tr key={entry._id}>
                    <td className="px-5 py-4 font-medium text-ink">{entry.entryNumber}</td>
                    <td className="px-5 py-4 text-muted">{new Date(entry.date).toLocaleDateString()}</td>
                    <td className="px-5 py-4 text-ink">{entry.memo || '—'}</td>
                    <td className="px-5 py-4">{money(entry.totalDebit)}</td>
                    <td className="px-5 py-4">{money(entry.totalCredit)}</td>
                    <td className="px-5 py-4 capitalize">{entry.status}</td>
                    <td className="px-5 py-4">
                      {entry.status === 'draft' && <button onClick={() => postEntry(entry._id)} className="inline-flex items-center gap-1 font-semibold text-olive"><Send size={14} /> Post</button>}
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
