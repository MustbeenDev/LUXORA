import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  Wallet,
  CheckCircle,
  Clock,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../services/api';

const categories = [
  'Shipping',
  'Marketing',
  'Salary',
  'Packaging',
  'Rent & Utilities',
  'Office',
  'Maintenance',
  'Other',
];

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

const initialForm = {
  title: '',
  category: 'Shipping',
  amount: '',
  description: '',
  paymentMethod: 'Cash',
  expenseDate: new Date().toISOString().slice(0, 10),
  status: 'paid',
};

export default function AdminExpenses() {
  const [data, setData] = useState({
    summary: {},
    expenses: [],
    pagination: {},
  });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialForm);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        search,
        category,
      });
      const response = await api.get(`/admin/expenses?${params}`);

      setData(response);
    } catch (err) {
      setError(err.message || 'Unable to load expenses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [page, search, category]);

  const openCreate = () => {
    setEditing(null);
    setForm(initialForm);
    setModal(true);
  };

  const openEdit = (expense) => {
    setEditing(expense);
    setForm({
      title: expense.title || '',
      category: expense.category || 'Other',
      amount: expense.amount || '',
      description: expense.description || '',
      paymentMethod: expense.paymentMethod || 'Cash',
      expenseDate: expense.expenseDate
        ? new Date(expense.expenseDate).toISOString().slice(0, 10)
        : initialForm.expenseDate,
      status: expense.status || 'paid',
    });
    setModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || Number(form.amount) <= 0) {
      setError('Enter a valid title and amount.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      if (editing) {
        await api.patch(`/admin/expenses/${editing._id}`, form);
      } else {
        await api.post('/admin/expenses', form);
      }

      setModal(false);
      setEditing(null);
      setForm(initialForm);
      await fetchExpenses();
    } catch (err) {
      setError(err.message || 'Unable to save expense.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (expense) => {
    const confirmed = window.confirm(
      `Delete expense "${expense.title}"?`,
    );

    if (!confirmed) return;

    try {
      await api.delete(`/admin/expenses/${expense._id}`);
      await fetchExpenses();
    } catch (err) {
      setError(err.message || 'Unable to delete expense.');
    }
  };

  const summary = data.summary || {};
  const expenses = data.expenses || [];
  const pagination = data.pagination || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            Expenses Management
          </h1>
          <p className="mt-1 text-sm text-muted">
            Record, track and manage business expenses.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus size={17} />
          Add Expense
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: 'Total Expenses',
            value: summary.totalExpenses,
            icon: Wallet,
            color: 'bg-blue-100 text-blue-700',
          },
          {
            title: 'Paid Expenses',
            value: summary.paidExpenses,
            icon: CheckCircle,
            color: 'bg-green-100 text-green-700',
          },
          {
            title: 'Pending Expenses',
            value: summary.pendingExpenses,
            icon: Clock,
            color: 'bg-amber-100 text-amber-700',
          },
          {
            title: 'Expense Records',
            value: summary.expenseCount,
            icon: Wallet,
            color: 'bg-purple-100 text-purple-700',
            count: true,
          },
        ].map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-line bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">{card.title}</p>
                <div className={`rounded-xl p-3 ${card.color}`}>
                  <Icon size={20} />
                </div>
              </div>
              <h2 className="mt-4 text-2xl font-semibold text-ink">
                {card.count ? card.value || 0 : money(card.value)}
              </h2>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-line bg-card">
        <div className="flex flex-col justify-between gap-4 border-b border-line p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-semibold text-ink">All Expenses</h2>
            <p className="mt-1 text-sm text-muted">
              View and manage your expense records.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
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
                placeholder="Search expenses..."
                className="w-full rounded-xl border border-line bg-page py-2.5 pl-9 pr-3 text-sm outline-none sm:w-52"
              />
            </div>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-line bg-page px-3 py-2.5 text-sm outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <button
              onClick={fetchExpenses}
              className="rounded-xl border border-line bg-page p-2.5 text-ink"
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-muted">
            Loading expenses...
          </div>
        ) : expenses.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted">
            No expenses found. Add your first expense.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-page text-muted">
                  <tr>
                    <th className="px-5 py-4 font-medium">Expense</th>
                    <th className="px-5 py-4 font-medium">Category</th>
                    <th className="px-5 py-4 font-medium">Date</th>
                    <th className="px-5 py-4 font-medium">Amount</th>
                    <th className="px-5 py-4 font-medium">Payment</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {expenses.map((expense) => (
                    <tr key={expense._id} className="hover:bg-page/70">
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">
                          {expense.title}
                        </p>
                        <p className="text-xs text-muted">
                          {expense.expenseNumber}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {expense.category}
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {new Date(expense.expenseDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 font-semibold text-ink">
                        {money(expense.amount)}
                      </td>
                      <td className="px-5 py-4 text-ink">
                        {expense.paymentMethod}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                          expense.status === 'paid'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                          {expense.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEdit(expense)}
                            className="rounded-lg border border-line p-2 text-ink hover:bg-page"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(expense)}
                            className="rounded-lg border border-line p-2 text-red-600 hover:bg-red-50"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-line p-5">
              <p className="text-sm text-muted">
                Page {pagination.page || 1} of {pagination.totalPages || 1}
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

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-card p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-ink">
                {editing ? 'Edit Expense' : 'Add New Expense'}
              </h2>
              <button
                onClick={() => setModal(false)}
                className="rounded-lg p-2 hover:bg-page"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Expense Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Monthly shipping charges"
                  className="w-full rounded-xl border border-line bg-page px-3 py-3 text-sm outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-line bg-page px-3 py-3 text-sm outline-none"
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Amount *
                  </label>
                  <input
                    required
                    min="0.01"
                    step="0.01"
                    type="number"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-line bg-page px-3 py-3 text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Payment Method
                  </label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full rounded-xl border border-line bg-page px-3 py-3 text-sm outline-none"
                  >
                    {['Cash', 'Card', 'Bank Transfer', 'Other'].map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-line bg-page px-3 py-3 text-sm outline-none"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Expense Date
                  </label>
                  <input
                    type="date"
                    value={form.expenseDate}
                    onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
                    className="w-full rounded-xl border border-line bg-page px-3 py-3 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Description
                </label>
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional details..."
                  className="w-full rounded-xl border border-line bg-page px-3 py-3 text-sm outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="rounded-xl border border-line px-4 py-2.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  disabled={saving}
                  type="submit"
                  className="rounded-xl bg-olive px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Update Expense' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
