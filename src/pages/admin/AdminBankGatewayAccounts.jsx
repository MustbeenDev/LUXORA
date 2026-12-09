import { useEffect, useState } from 'react';
import {
  Building2,
  CreditCard,
  Plus,
  Pencil,
  Power,
  RefreshCw,
  Star,
  X,
} from 'lucide-react';
import { api } from '../../services/api';

const initialForm = {
  accountName: '',
  category: 'bank',
  provider: '',
  bankName: '',
  accountHolder: '',
  accountType: 'current',
  lastFourDigits: '',
  currency: 'USD',
  environment: 'test',
  notes: '',
  isDefault: false,
};

const money = (value, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export default function AdminBankGatewayAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const data = await api.get('/admin/bank-gateway-accounts');
      setAccounts(data.accounts || []);
      setSummary(data.summary || {});
    } catch (err) {
      setError(err.message || 'Failed to load accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(initialForm);
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const openEdit = (account) => {
    setEditingId(account._id);
    setForm({
      accountName: account.accountName || '',
      category: account.category,
      provider: account.provider || '',
      bankName: account.bankName || '',
      accountHolder: account.accountHolder || '',
      accountType: account.accountType || 'other',
      lastFourDigits: account.lastFourDigits || '',
      currency: account.currency || 'USD',
      environment: account.environment || 'test',
      notes: account.notes || '',
      isDefault: Boolean(account.isDefault),
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    try {
      setSaving(true);

      const payload = {
        ...form,
        bankName: form.category === 'bank' ? form.bankName : '',
        accountHolder: form.category === 'bank' ? form.accountHolder : '',
        lastFourDigits: form.category === 'bank' ? form.lastFourDigits : '',
        environment: form.category === 'gateway' ? 'test' : 'not_applicable',
      };

      if (editingId) {
        await api.patch(`/admin/bank-gateway-accounts/${editingId}`, payload);
        setSuccess('Account updated successfully.');
      } else {
        await api.post('/admin/bank-gateway-accounts', payload);
        setSuccess('Account created successfully.');
      }

      setShowForm(false);
      setForm(initialForm);
      setEditingId(null);
      await loadAccounts();
    } catch (err) {
      setError(err.message || 'Unable to save account.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (account) => {
    const status = account.status === 'active' ? 'inactive' : 'active';

    try {
      setError('');
      await api.patch(
        `/admin/bank-gateway-accounts/${account._id}/status`,
        { status },
      );
      setSuccess(`Account ${status === 'active' ? 'activated' : 'deactivated'}.`);
      await loadAccounts();
    } catch (err) {
      setError(err.message || 'Unable to update status.');
    }
  };

  const visibleAccounts = accounts.filter((account) => {
    if (filter === 'all') return true;
    if (filter === 'active' || filter === 'inactive') {
      return account.status === filter;
    }
    return account.category === filter;
  });

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Bank & Gateway Accounts
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage your bank accounts and payment gateway records.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadAccounts}
            className="flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink hover:bg-page"
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Plus size={17} /> Add Account
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Total Accounts', summary.total, Building2],
          ['Bank Accounts', summary.banks, Building2],
          ['Payment Gateways', summary.gateways, CreditCard],
          ['Active Accounts', summary.active, Power],
        ].map(([label, value, Icon]) => (
          <div key={label} className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">{label}</p>
              <Icon size={19} className="text-olive" />
            </div>
            <p className="mt-3 text-2xl font-bold text-ink">
              {value ?? 0}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['all', 'All Accounts'],
          ['bank', 'Bank Accounts'],
          ['gateway', 'Gateways'],
          ['active', 'Active'],
          ['inactive', 'Inactive'],
        ].map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`rounded-xl px-4 py-2 text-sm font-medium ${
              filter === value
                ? 'bg-olive text-white'
                : 'border border-line bg-card text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center text-muted">
          Loading accounts...
        </div>
      ) : visibleAccounts.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <Building2 size={35} className="mx-auto text-muted" />
          <p className="mt-3 font-semibold text-ink">No accounts found</p>
          <p className="mt-1 text-sm text-muted">
            Add your first bank account or payment gateway.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-line bg-page text-muted">
              <tr>
                {[
                  'Account',
                  'Category',
                  'Provider / Bank',
                  'Reference',
                  'Currency',
                  'Status',
                  'Actions',
                ].map((heading) => (
                  <th key={heading} className="px-5 py-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleAccounts.map((account) => (
                <tr key={account._id} className="border-b border-line last:border-0">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-ink">{account.accountName}</p>
                    {account.isDefault && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-gold">
                        <Star size={12} fill="currentColor" /> Default
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 capitalize text-ink">
                    {account.category}
                    {account.environment === 'test' && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">
                        Test
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-ink">
                    {account.category === 'bank'
                      ? account.bankName || account.provider
                      : account.provider}
                  </td>
                  <td className="px-5 py-4 text-muted">
                    {account.category === 'bank' && account.lastFourDigits
                      ? `•••• ${account.lastFourDigits}`
                      : '—'}
                  </td>
                  <td className="px-5 py-4 text-ink">{account.currency}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        account.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {account.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(account)}
                        title="Edit account"
                        className="rounded-lg border border-line p-2 text-ink hover:bg-page"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => toggleStatus(account)}
                        title={account.status === 'active' ? 'Deactivate' : 'Activate'}
                        className="rounded-lg border border-line p-2 text-ink hover:bg-page"
                      >
                        <Power size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-card p-5 shadow-xl md:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-ink">
                  {editingId ? 'Edit Account' : 'Add Account'}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Do not enter passwords, full account numbers or secret API keys.
                </p>
              </div>
              <button onClick={closeForm} className="rounded-lg p-2 hover:bg-page">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-sm text-muted">
                  Account Name *
                  <input
                    required
                    value={form.accountName}
                    onChange={(e) => updateField('accountName', e.target.value)}
                    placeholder="e.g. Main Business Account"
                    className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink outline-none"
                  />
                </label>

                <label className="space-y-1 text-sm text-muted">
                  Category *
                  <select
                    value={form.category}
                    disabled={Boolean(editingId)}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                  >
                    <option value="bank">Bank Account</option>
                    <option value="gateway">Payment Gateway</option>
                  </select>
                </label>

                <label className="space-y-1 text-sm text-muted">
                  Provider *
                  <input
                    required
                    value={form.provider}
                    onChange={(e) => updateField('provider', e.target.value)}
                    placeholder="e.g. Stripe, PayPal, HBL"
                    className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                  />
                </label>

                <label className="space-y-1 text-sm text-muted">
                  Currency
                  <select
                    value={form.currency}
                    onChange={(e) => updateField('currency', e.target.value)}
                    className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                  >
                    <option value="USD">USD</option>
                    <option value="PKR">PKR</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </label>

                {form.category === 'bank' && (
                  <>
                    <label className="space-y-1 text-sm text-muted">
                      Bank Name
                      <input
                        value={form.bankName}
                        onChange={(e) => updateField('bankName', e.target.value)}
                        placeholder="Bank name"
                        className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                      />
                    </label>

                    <label className="space-y-1 text-sm text-muted">
                      Account Holder
                      <input
                        value={form.accountHolder}
                        onChange={(e) => updateField('accountHolder', e.target.value)}
                        placeholder="Account holder name"
                        className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                      />
                    </label>

                    <label className="space-y-1 text-sm text-muted">
                      Account Type
                      <select
                        value={form.accountType}
                        onChange={(e) => updateField('accountType', e.target.value)}
                        className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                      >
                        <option value="current">Current</option>
                        <option value="savings">Savings</option>
                        <option value="business">Business</option>
                        <option value="other">Other</option>
                      </select>
                    </label>

                    <label className="space-y-1 text-sm text-muted">
                      Last 4 Digits Only
                      <input
                        maxLength={4}
                        inputMode="numeric"
                        pattern="[0-9]{4}"
                        value={form.lastFourDigits}
                        onChange={(e) =>
                          updateField(
                            'lastFourDigits',
                            e.target.value.replace(/\D/g, '').slice(0, 4),
                          )
                        }
                        placeholder="1234"
                        className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                      />
                    </label>
                  </>
                )}

                {form.category === 'gateway' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 sm:col-span-2">
                    Gateway records are limited to test mode in this project.
                    This does not verify a live connection or store API keys.
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => updateField('isDefault', e.target.checked)}
                />
                Set as default account for this category
              </label>

              <label className="block space-y-1 text-sm text-muted">
                Notes
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Optional notes..."
                  className="w-full rounded-xl border border-line bg-page px-3 py-2.5 text-ink"
                />
              </label>

              <div className="flex justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-line px-4 py-2.5 text-sm text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-olive px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Account' : 'Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
