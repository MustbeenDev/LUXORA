import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Wallet,
  RefreshCw,
} from 'lucide-react';
import { api } from '../../services/api';
import { AdminPageHeader } from '../admin/AdminUI';
import { adminButton } from '../admin/adminStyles';

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

const date = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

// Same styles as the admin panel (adminStyles.js / AdminUI.jsx).
const inputClass =
  'w-full rounded-md border border-line bg-card px-3 py-2.5 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

const buttonClass = adminButton.primary;

const secondaryButtonClass = adminButton.secondary;

const panelClass = 'overflow-hidden rounded-lg border border-line bg-card';

const emptyCustomer = {
  name: '',
  companyName: '',
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  city: '',
  notes: '',
};

const emptyItem = {
  productName: '',
  quantity: '1',
  unitPrice: '0',
};

/** Same page heading as the admin panel. */
function Heading({ title, description, children }) {
  return <AdminPageHeader title={title} description={description} actions={children} />;
}

function Notice({ error, success }) {
  return (
    <>
      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {success}
        </p>
      )}
    </>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function Panel({ title, children }) {
  return (
    <section className={panelClass}>
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-[15px] font-semibold text-ink">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-card p-5">
      <p className="text-xs font-medium text-muted">
        {label}
      </p>
      <strong className="mt-3 block text-2xl font-semibold text-ink">
        {value}
      </strong>
    </div>
  );
}

function TableHead({ children }) {
  return (
    <thead className="bg-page/60 text-[10px] uppercase tracking-wide text-muted">
      {children}
    </thead>
  );
}

function EmptyRow({ colSpan, children }) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="p-10 text-center text-sm text-muted"
      >
        {children}
      </td>
    </tr>
  );
}

// --------------------------------------------------
// MY CUSTOMERS
// --------------------------------------------------

export function SupplierCustomers() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({ ...emptyCustomer });
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCustomers = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/supplier/customers');
      setCustomers(response?.customers || []);
    } catch (err) {
      setError(
        err?.message ||
        'Could not load customers.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const change = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm({ ...emptyCustomer });
    setEditingId('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!form.name.trim()) {
      setError('Customer name is required.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        companyName: form.companyName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        notes: form.notes.trim(),
      };

      if (editingId) {
        await api.patch(
          `/supplier/customers/${editingId}`,
          payload,
        );

        setSuccess('Customer updated successfully.');
      } else {
        await api.post('/supplier/customers', payload);
        setSuccess('Customer created successfully.');
      }

      resetForm();
      await loadCustomers();
    } catch (err) {
      setError(
        err?.message ||
        'Could not save customer.',
      );
    } finally {
      setSaving(false);
    }
  };

  const editCustomer = (customer) => {
    setEditingId(customer._id);

    setForm({
      name: customer.name || '',
      companyName: customer.companyName || '',
      email: customer.email || '',
      phone: customer.phone || '',
      whatsapp: customer.whatsapp || '',
      address: customer.address || '',
      city: customer.city || '',
      notes: customer.notes || '',
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const toggleStatus = async (customer) => {
    setError('');
    setSuccess('');

    try {
      await api.patch(
        `/supplier/customers/${customer._id}`,
        {
          status:
            customer.status === 'active'
              ? 'inactive'
              : 'active',
        },
      );

      setSuccess('Customer status updated.');
      await loadCustomers();
    } catch (err) {
      setError(
        err?.message ||
        'Could not update customer status.',
      );
    }
  };

  const filtered = customers.filter((customer) =>
    [
      customer.name,
      customer.companyName,
      customer.email,
      customer.phone,
      customer.whatsapp,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <>
      <Heading
        title="My Customers"
        description="Manage the customers you supply products to."
      >
        <span className="rounded-lg border border-line bg-card px-4 py-3 text-sm text-muted">
          {customers.length} customers
        </span>
      </Heading>

      <Notice error={error} success={success} />

      <div className="mb-6">
        <Panel title={editingId ? 'Edit customer' : 'Add new customer'}>
          <form
            onSubmit={submit}
            className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            <Field label="Customer name *">
              <input
                className={inputClass}
                name="name"
                value={form.name}
                onChange={change}
                maxLength={100}
                required
              />
            </Field>

            <Field label="Company name">
              <input
                className={inputClass}
                name="companyName"
                value={form.companyName}
                onChange={change}
                maxLength={150}
              />
            </Field>

            <Field label="Email">
              <input
                className={inputClass}
                type="email"
                name="email"
                value={form.email}
                onChange={change}
                maxLength={150}
              />
            </Field>

            <Field label="Phone">
              <input
                className={inputClass}
                name="phone"
                value={form.phone}
                onChange={change}
                maxLength={30}
              />
            </Field>

            <Field label="WhatsApp">
              <input
                className={inputClass}
                name="whatsapp"
                value={form.whatsapp}
                onChange={change}
                maxLength={30}
              />
            </Field>

            <Field label="City">
              <input
                className={inputClass}
                name="city"
                value={form.city}
                onChange={change}
                maxLength={100}
              />
            </Field>

            <Field label="Address">
              <input
                className={inputClass}
                name="address"
                value={form.address}
                onChange={change}
                maxLength={300}
              />
            </Field>

            <Field label="Notes">
              <input
                className={inputClass}
                name="notes"
                value={form.notes}
                onChange={change}
                maxLength={1000}
              />
            </Field>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={saving}
                className={buttonClass}
              >
                <Plus size={16} />
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update customer'
                    : 'Add customer'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </Panel>
      </div>

      <Panel title="Customer directory">
        <div className="border-b border-line p-5">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 sm:max-w-sm">
            <Search size={17} className="text-muted" />

            <input
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              placeholder="Search customers..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-muted">
            Loading customers...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left">
              <TableHead>
                <tr>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">City</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </TableHead>

              <tbody className="divide-y divide-line">
                {filtered.map((customer) => (
                  <tr
                    key={customer._id}
                    className="text-xs transition hover:bg-page/60"
                  >
                    <td className="p-4">
                      <strong className="text-ink">
                        {customer.name}
                      </strong>
                      <p className="mt-1 text-muted">
                        {customer.companyName}
                      </p>
                    </td>

                    <td className="p-4">
                      <p>{customer.phone || '—'}</p>
                      <p className="mt-1 text-muted">
                        {customer.email || '—'}
                      </p>
                    </td>

                    <td className="p-4">
                      {customer.city || '—'}
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 font-semibold ${
                          customer.status === 'active'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-stone-100 text-muted'
                        }`}
                      >
                        {customer.status}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => editCustomer(customer)}
                          className="text-gold transition hover:text-olive"
                          title="Edit customer"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleStatus(customer)}
                          className="text-xs text-muted underline decoration-line underline-offset-4 transition hover:text-olive"
                        >
                          {customer.status === 'active'
                            ? 'Deactivate'
                            : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!filtered.length && (
                  <EmptyRow colSpan="5">
                    No customers found.
                  </EmptyRow>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

// --------------------------------------------------
// MY SALES
// --------------------------------------------------

export function SupplierSales() {
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [saleDate, setSaleDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [customerResponse, salesResponse] =
        await Promise.all([
          api.get('/supplier/customers'),
          api.get('/supplier/sales?page=1&limit=100'),
        ]);

      setCustomers(
        (customerResponse?.customers || []).filter(
          (customer) => customer.status === 'active',
        ),
      );

      setSales(salesResponse?.sales || []);
    } catch (err) {
      setError(
        err?.message ||
        'Could not load sales data.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateItem = (index, field, value) => {
    setItems((current) =>
      current.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item,
      ),
    );
  };

  const addItem = () => {
    setItems((current) => [
      ...current,
      { ...emptyItem },
    ]);
  };

  const removeItem = (index) => {
    setItems((current) =>
      current.filter((_, i) => i !== index),
    );
  };

  const total = Number(
    items.reduce((sum, item) => {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (
        !Number.isFinite(quantity) ||
        !Number.isFinite(unitPrice)
      ) {
        return sum;
      }

      return sum + quantity * unitPrice;
    }, 0).toFixed(2),
  );

  const validItems =
    items.length > 0 &&
    items.every((item) => {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      return (
        item.productName.trim().length > 0 &&
        Number.isFinite(quantity) &&
        quantity > 0 &&
        Number.isFinite(unitPrice) &&
        unitPrice >= 0
      );
    });

  const canRecordSale =
    !saving &&
    !loading &&
    customers.length > 0 &&
    Boolean(customerId) &&
    validItems &&
    Number.isFinite(total) &&
    total > 0;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!customerId) {
      setError('Please select a customer.');
      return;
    }

    if (!validItems) {
      setError(
        'Please check all product names, quantities and prices.',
      );
      return;
    }

    if (!Number.isFinite(total) || total <= 0) {
      setError('Sale total must be greater than zero.');
      return;
    }

    setSaving(true);

    try {
      await api.post('/supplier/sales', {
        customerId,
        saleDate,
        notes: notes.trim(),
        items: items.map((item) => ({
          productName: item.productName.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        })),
      });

      setSuccess('Sale recorded successfully.');
      setCustomerId('');
      setItems([{ ...emptyItem }]);
      setNotes('');
      setSaleDate(new Date().toISOString().slice(0, 10));

      await loadData();
    } catch (err) {
      setError(
        err?.message ||
        'Could not create sale.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Heading
        title="My Sales"
        description="Record products supplied to your own customers."
      />

      <Notice error={error} success={success} />

      <Panel title="Create supply sale">
        <form onSubmit={submit} className="space-y-5 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer *">
              <select
                className={inputClass}
                value={customerId}
                onChange={(event) =>
                  setCustomerId(event.target.value)
                }
                required
              >
                <option value="">Select customer</option>

                {customers.map((customer) => (
                  <option
                    key={customer._id}
                    value={customer._id}
                  >
                    {customer.name}
                    {customer.companyName
                      ? ` — ${customer.companyName}`
                      : ''}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Sale date">
              <input
                className={inputClass}
                type="date"
                value={saleDate}
                onChange={(event) =>
                  setSaleDate(event.target.value)
                }
                required
              />
            </Field>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                Sale items
              </h3>

              <button
                type="button"
                onClick={addItem}
                className="text-xs font-semibold text-gold transition hover:text-olive"
              >
                <Plus size={15} className="mr-1 inline" />
                Add item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, index) => {
                const lineTotal =
                  Number(item.quantity || 0) *
                  Number(item.unitPrice || 0);

                return (
                  <div
                    key={index}
                    className="grid gap-3 rounded-lg border border-line bg-page/60 p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5">
                      <Field label="Product name">
                        <input
                          className={inputClass}
                          value={item.productName}
                          onChange={(event) =>
                            updateItem(
                              index,
                              'productName',
                              event.target.value,
                            )
                          }
                          placeholder="Product name"
                          maxLength={150}
                          required
                        />
                      </Field>
                    </div>

                    <div className="sm:col-span-2">
                      <Field label="Quantity">
                        <input
                          className={inputClass}
                          type="number"
                          min="0.001"
                          step="any"
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(
                              index,
                              'quantity',
                              event.target.value,
                            )
                          }
                          required
                        />
                      </Field>
                    </div>

                    <div className="sm:col-span-2">
                      <Field label="Unit price">
                        <input
                          className={inputClass}
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(event) =>
                            updateItem(
                              index,
                              'unitPrice',
                              event.target.value,
                            )
                          }
                          required
                        />
                      </Field>
                    </div>

                    <div className="sm:col-span-2">
                      <Field label="Line total">
                        <div className="py-3 text-sm font-semibold text-ink">
                          {money(
                            Number.isFinite(lineTotal)
                              ? lineTotal
                              : 0,
                          )}
                        </div>
                      </Field>
                    </div>

                    <div className="flex items-end sm:col-span-1">
                      <button
                        type="button"
                        disabled={items.length === 1}
                        onClick={() => removeItem(index)}
                        className="mb-2 text-xs font-medium text-red-600 transition hover:text-red-800 disabled:opacity-30"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Field label="Notes">
            <textarea
              className={inputClass}
              rows="2"
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              maxLength={1000}
            />
          </Field>

          <div className="flex flex-col justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs text-muted">
                Sale total
              </p>
              <strong className="text-2xl text-ink">
                {money(total)}
              </strong>
            </div>

            <button
              type="submit"
              disabled={!canRecordSale}
              className={buttonClass}
            >
              <Plus size={16} />
              {saving ? 'Recording...' : 'Record sale'}
            </button>
          </div>

          {!customers.length && !loading && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
              Add an active customer in My Customers before
              recording a sale.
            </p>
          )}
        </form>
      </Panel>

      <div className="mt-6">
        <Panel title="Recent sales">
          {loading ? (
            <p className="p-8 text-center text-sm text-muted">
              Loading sales...
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left">
                <TableHead>
                  <tr>
                    <th className="p-4">Invoice</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Paid</th>
                    <th className="p-4">Balance</th>
                    <th className="p-4">Status</th>
                  </tr>
                </TableHead>

                <tbody className="divide-y divide-line">
                  {sales.map((sale) => (
                    <tr
                      key={sale._id}
                      className="text-xs transition hover:bg-page/60"
                    >
                      <td className="p-4 font-semibold text-ink">
                        {sale.invoiceNumber}
                      </td>
                      <td className="p-4">
                        {sale.customer?.name || '—'}
                      </td>
                      <td className="p-4">
                        {date(sale.saleDate)}
                      </td>
                      <td className="p-4">
                        {money(sale.total)}
                      </td>
                      <td className="p-4 font-medium text-sale">
                        {money(sale.amountPaid)}
                      </td>
                      <td className="p-4">
                        {money(sale.balanceDue)}
                      </td>
                      <td className="p-4 capitalize">
                        {sale.paymentStatus}
                      </td>
                    </tr>
                  ))}

                  {!sales.length && (
                    <EmptyRow colSpan="7">
                      No sales recorded yet.
                    </EmptyRow>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

// --------------------------------------------------
// CUSTOMER PAYMENTS
// --------------------------------------------------

export function SupplierCustomerPayments() {
  const [sales, setSales] = useState([]);
  const [selectedSale, setSelectedSale] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAt, setPaidAt] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [referenceNumber, setReferenceNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSales = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(
        '/supplier/sales?page=1&limit=100',
      );

      setSales(response?.sales || []);
    } catch (err) {
      setError(
        err?.message ||
        'Could not load sales.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSales();
  }, []);

  const outstandingSales = sales.filter(
    (sale) =>
      Number(sale.balanceDue || 0) > 0 &&
      sale.status !== 'cancelled',
  );

  const currentSale = outstandingSales.find(
    (sale) => sale._id === selectedSale,
  );

  const roundedAmount = Number(
    Number(amount).toFixed(2),
  );

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedSale || !currentSale) {
      setError('Select an outstanding sale first.');
      return;
    }

    if (
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0 ||
      !Number.isFinite(roundedAmount) ||
      roundedAmount <= 0
    ) {
      setError('Enter a valid payment amount.');
      return;
    }

    if (roundedAmount > Number(currentSale.balanceDue || 0)) {
      setError('Payment cannot exceed the outstanding balance.');
      return;
    }

    setSaving(true);

    try {
      await api.post(
        `/supplier/sales/${selectedSale}/payments`,
        {
          amount: roundedAmount,
          paymentMethod,
          paidAt,
          referenceNumber: referenceNumber.trim(),
          accountName: accountName.trim(),
          notes: notes.trim(),
        },
      );

      setSuccess('Customer payment recorded successfully.');
      setAmount('');
      setReferenceNumber('');
      setAccountName('');
      setNotes('');
      setSelectedSale('');

      await loadSales();
    } catch (err) {
      setError(
        err?.message ||
        'Could not record payment.',
      );
    } finally {
      setSaving(false);
    }
  };

  const paymentRows = sales.flatMap((sale) =>
    (sale.payments || []).map((payment) => ({
      ...payment,
      invoiceNumber: sale.invoiceNumber,
      customerName: sale.customer?.name || '—',
    })),
  );

  paymentRows.sort(
    (a, b) => new Date(b.paidAt) - new Date(a.paidAt),
  );

  const received = Number(
    paymentRows.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0,
    ).toFixed(2),
  );

  return (
    <>
      <Heading
        title="Customer Payments"
        description="Record and review payments received from your customers."
      />

      <Notice error={error} success={success} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <SummaryCard
          label="Payments recorded"
          value={paymentRows.length}
        />

        <SummaryCard
          label="Total received in loaded sales"
          value={money(received)}
        />
      </div>

      <Panel title="Receive customer payment">
        <form
          onSubmit={submit}
          className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3"
        >
          <Field label="Sale / Invoice *">
            <select
              className={inputClass}
              value={selectedSale}
              onChange={(event) =>
                setSelectedSale(event.target.value)
              }
              required
            >
              <option value="">Select outstanding sale</option>

              {outstandingSales.map((sale) => (
                <option key={sale._id} value={sale._id}>
                  {sale.invoiceNumber} —{' '}
                  {sale.customer?.name || 'Customer'} — Due{' '}
                  {money(sale.balanceDue)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Payment amount *">
            <input
              className={inputClass}
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value)
              }
              required
            />
          </Field>

          <Field label="Payment date">
            <input
              className={inputClass}
              type="date"
              value={paidAt}
              onChange={(event) =>
                setPaidAt(event.target.value)
              }
              required
            />
          </Field>

          <Field label="Payment method">
            <select
              className={inputClass}
              value={paymentMethod}
              onChange={(event) =>
                setPaymentMethod(event.target.value)
              }
            >
              <option value="cash">Cash</option>
              <option value="bank">Bank</option>
              <option value="card">Card</option>
              <option value="online">Online</option>
              <option value="other">Other</option>
            </select>
          </Field>

          <Field label="Reference number">
            <input
              className={inputClass}
              value={referenceNumber}
              onChange={(event) =>
                setReferenceNumber(event.target.value)
              }
              maxLength={100}
            />
          </Field>

          <Field label="Account name">
            <input
              className={inputClass}
              value={accountName}
              onChange={(event) =>
                setAccountName(event.target.value)
              }
              maxLength={100}
            />
          </Field>

          <div className="sm:col-span-2 xl:col-span-3">
            <Field label="Notes">
              <textarea
                className={inputClass}
                rows="2"
                value={notes}
                onChange={(event) =>
                  setNotes(event.target.value)
                }
                maxLength={500}
              />
            </Field>
          </div>

          {currentSale && (
            <div className="rounded-lg border border-line bg-page/60 p-4 text-sm sm:col-span-2 xl:col-span-3">
              <p>
                Customer:{' '}
                <strong className="text-ink">
                  {currentSale.customer?.name || '—'}
                </strong>
              </p>

              <p className="mt-1">
                Invoice total:{' '}
                <strong>{money(currentSale.total)}</strong>
              </p>

              <p className="mt-1">
                Already paid:{' '}
                <strong className="text-sale">
                  {money(currentSale.amountPaid)}
                </strong>
              </p>

              <p className="mt-1">
                Outstanding:{' '}
                <strong className="text-olive">
                  {money(currentSale.balanceDue)}
                </strong>
              </p>
            </div>
          )}

          <div className="sm:col-span-2 xl:col-span-3">
            <button
              type="submit"
              className={buttonClass}
              disabled={
                saving ||
                loading ||
                !outstandingSales.length ||
                !selectedSale
              }
            >
              <Wallet size={16} />
              {saving ? 'Recording...' : 'Record payment'}
            </button>
          </div>

          {!loading && !outstandingSales.length && (
            <p className="text-xs text-muted sm:col-span-2 xl:col-span-3">
              No outstanding sales available for payment.
            </p>
          )}
        </form>
      </Panel>

      <div className="mt-6">
        <Panel title="Received payment transactions">
          {loading ? (
            <p className="p-8 text-center text-sm text-muted">
              Loading payments...
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left">
                <TableHead>
                  <tr>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Invoice</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Method</th>
                    <th className="p-4">Reference</th>
                  </tr>
                </TableHead>

                <tbody className="divide-y divide-line">
                  {paymentRows.map((payment, index) => (
                    <tr
                      key={payment._id || index}
                      className="text-xs transition hover:bg-page/60"
                    >
                      <td className="p-4">
                        {payment.customerName}
                      </td>

                      <td className="p-4 font-semibold">
                        {payment.invoiceNumber}
                      </td>

                      <td className="p-4">
                        {date(payment.paidAt)}
                      </td>

                      <td className="p-4 font-semibold text-sale">
                        {money(payment.amount)}
                      </td>

                      <td className="p-4 capitalize">
                        {payment.paymentMethod}
                      </td>

                      <td className="p-4">
                        {payment.referenceNumber || '—'}
                      </td>
                    </tr>
                  ))}

                  {!paymentRows.length && (
                    <EmptyRow colSpan="6">
                      No customer payments recorded yet.
                    </EmptyRow>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

// --------------------------------------------------
// CUSTOMER STATEMENTS
// --------------------------------------------------

export function SupplierCustomerStatements() {
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [statement, setStatement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api.get('/supplier/customers')
      .then((response) => {
        if (active) {
          setCustomers(response?.customers || []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.message ||
            'Could not load customers.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadStatement = async (event) => {
    event?.preventDefault();
    setError('');
    setStatement(null);

    if (!customerId) {
      setError('Select a customer.');
      return;
    }

    if (from && to && from > to) {
      setError('Start date cannot be after end date.');
      return;
    }

    setGenerating(true);

    try {
      const params = new URLSearchParams();

      if (from) params.set('from', from);
      if (to) params.set('to', to);

      const query = params.toString();

      const response = await api.get(
        `/supplier/customers/${customerId}/statement${
          query ? `?${query}` : ''
        }`,
      );

      setStatement(response);
    } catch (err) {
      setError(
        err?.message ||
        'Could not load customer statement.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const downloadCsv = () => {
    if (!statement) return;

    const rows = [
      [
        'Invoice',
        'Sale Date',
        'Total',
        'Paid',
        'Balance',
        'Payment Status',
      ],
      ...(statement.sales || []).map((sale) => [
        sale.invoiceNumber,
        sale.saleDate
          ? new Date(sale.saleDate).toISOString().slice(0, 10)
          : '',
        sale.total,
        sale.amountPaid,
        sale.balanceDue,
        sale.paymentStatus,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? '').replace(/"/g, '""')}"`,
          )
          .join(','),
      )
      .join('\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = `customer-statement-${
      (statement.customer?.name || 'customer')
        .replace(/[^a-z0-9-_]/gi, '-')
    }.csv`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Heading
        title="Customer Statements"
        description="Review each customer's sales, payments and outstanding balance."
      />

      {error && <Notice error={error} />}

      <Panel title="Select customer and statement period">
        <form
          onSubmit={loadStatement}
          className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4"
        >
          <Field label="Customer *">
            <select
              className={inputClass}
              value={customerId}
              onChange={(event) => {
                setCustomerId(event.target.value);
                setStatement(null);
              }}
              required
            >
              <option value="">Select customer</option>

              {customers.map((customer) => (
                <option
                  key={customer._id}
                  value={customer._id}
                >
                  {customer.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="From date">
            <input
              className={inputClass}
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </Field>

          <Field label="To date">
            <input
              className={inputClass}
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </Field>

          <div className="flex items-end">
            <button
              type="submit"
              className={buttonClass}
              disabled={loading || generating}
            >
              <RefreshCw size={16} />
              {generating
                ? 'Generating...'
                : 'Generate statement'}
            </button>
          </div>
        </form>
      </Panel>

      {loading && (
        <p className="py-8 text-center text-sm text-muted">
          Loading customers...
        </p>
      )}

      {generating && (
        <p className="py-8 text-center text-sm text-muted">
          Generating statement...
        </p>
      )}

      {statement && !generating && (
        <>
          <div className="mb-5 mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                {statement.customer?.name}
              </h2>
              <p className="text-xs text-muted">
                {statement.customer?.companyName}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadCsv}
                className={buttonClass}
              >
                Download CSV
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className={secondaryButtonClass}
              >
                Print
              </button>
            </div>
          </div>

          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <SummaryCard
              label="Total sales"
              value={money(statement.summary?.totalSales)}
            />

            <SummaryCard
              label="Total received"
              value={money(statement.summary?.totalPaid)}
            />

            <SummaryCard
              label="Outstanding balance"
              value={money(statement.summary?.balanceDue)}
            />
          </div>

          <div className="mb-6">
            <Panel title="Customer sales statement">
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left">
                  <TableHead>
                    <tr>
                      <th className="p-4">Invoice</th>
                      <th className="p-4">Sale date</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Paid</th>
                      <th className="p-4">Balance</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </TableHead>

                  <tbody className="divide-y divide-line">
                    {(statement.sales || []).map((sale) => (
                      <tr
                        key={sale._id}
                        className="text-xs transition hover:bg-page/60"
                      >
                        <td className="p-4 font-semibold">
                          {sale.invoiceNumber}
                        </td>

                        <td className="p-4">
                          {date(sale.saleDate)}
                        </td>

                        <td className="p-4">
                          {money(sale.total)}
                        </td>

                        <td className="p-4 font-medium text-sale">
                          {money(sale.amountPaid)}
                        </td>

                        <td className="p-4">
                          {money(sale.balanceDue)}
                        </td>

                        <td className="p-4 capitalize">
                          {sale.paymentStatus}
                        </td>
                      </tr>
                    ))}

                    {!statement.sales?.length && (
                      <EmptyRow colSpan="6">
                        No sales found for this period.
                      </EmptyRow>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>

          <Panel title="Payment transactions">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left">
                <TableHead>
                  <tr>
                    <th className="p-4">Invoice</th>
                    <th className="p-4">Payment date</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Method</th>
                    <th className="p-4">Reference</th>
                  </tr>
                </TableHead>

                <tbody className="divide-y divide-line">
                  {(statement.payments || []).map(
                    (payment, index) => (
                      <tr
                        key={payment._id || index}
                        className="text-xs transition hover:bg-page/60"
                      >
                        <td className="p-4 font-semibold">
                          {payment.invoiceNumber}
                        </td>

                        <td className="p-4">
                          {date(payment.paidAt)}
                        </td>

                        <td className="p-4 font-semibold text-sale">
                          {money(payment.amount)}
                        </td>

                        <td className="p-4 capitalize">
                          {payment.paymentMethod}
                        </td>

                        <td className="p-4">
                          {payment.referenceNumber || '—'}
                        </td>
                      </tr>
                    ),
                  )}

                  {!statement.payments?.length && (
                    <EmptyRow colSpan="5">
                      No payments found.
                    </EmptyRow>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </>
  );
}