
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  Package,
  Plus,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { api } from '../../services/api';
import { formatPrice } from '../../utils/format';

const EMPTY_FORM = {
  supplierId: '',
  productId: '',
  quantity: '1',
  unitCost: '',
  shippingCost: '0',
  otherCost: '0',
  amountPaid: '0',
  expectedDate: '',
  notes: '',
};

const selectClass =
  'h-10 w-full rounded-md border border-line bg-card px-3 text-[13px] text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/20';

const inputClass =
  'h-10 w-full rounded-md border border-line bg-card px-3 text-[13px] text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/20';

function StatusBadge({ status }) {
  const styles = {
    ordered: 'bg-blue-50 text-blue-700',
    partially_received: 'bg-gold/10 text-[#8A6A3D]',
    received: 'bg-olive/10 text-olive',
    cancelled: 'bg-red-50 text-red-600',
    unpaid: 'bg-red-50 text-red-600',
    partial: 'bg-gold/10 text-[#8A6A3D]',
    paid: 'bg-olive/10 text-olive',
  };

  const labels = {
    partially_received: 'Partially received',
    ordered: 'Ordered',
    received: 'Received',
    cancelled: 'Cancelled',
    unpaid: 'Unpaid',
    partial: 'Partially paid',
    paid: 'Paid',
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${styles[status] || 'bg-line text-muted'}`}>
      {labels[status] || status}
    </span>
  );
}

function Modal({ title, subtitle, onClose, children, size = 'max-w-2xl' }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/50 p-3 sm:p-6">
      <div className={`max-h-[92vh] w-full ${size} overflow-y-auto rounded-lg bg-card shadow-xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-card px-5 py-4">
          <div>
            <h2 className="font-serif text-xl text-ink">{title}</h2>
            {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-muted hover:bg-page"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PurchaseForm({ suppliers, products, onClose, onSave, saving }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const selectedProduct = products.find(
    (product) => String(product.id) === form.productId,
  );

  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitCost,
    0,
  );

  const total =
    subtotal +
    Math.max(0, Number(form.shippingCost) || 0) +
    Math.max(0, Number(form.otherCost) || 0);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const addItem = () => {
    setError('');

    const product = selectedProduct;
    const quantity = Number(form.quantity);
    const unitCost = Number(form.unitCost);

    if (!product) {
      setError('Please select a product.');
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      setError('Enter a valid product quantity.');
      return;
    }

    if (!Number.isFinite(unitCost) || unitCost < 0) {
      setError('Enter a valid purchase cost.');
      return;
    }

    const existing = items.find(
      (item) => item.productId === product.id,
    );

    if (existing) {
      setItems((current) =>
        current.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + quantity, unitCost }
            : item,
        ),
      );
    } else {
      setItems((current) => [
        ...current,
        {
          productId: product.id,
          productName: product.name,
          image: product.image,
          quantity,
          unitCost,
        },
      ]);
    }

    setForm((current) => ({
      ...current,
      productId: '',
      quantity: '1',
      unitCost: '',
    }));
  };

  const removeItem = (productId) => {
    setItems((current) =>
      current.filter((item) => item.productId !== productId),
    );
  };

  const updateItem = (productId, field, value) => {
    setItems((current) =>
      current.map((item) =>
        item.productId === productId
          ? { ...item, [field]: Number(value) }
          : item,
      ),
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.supplierId) {
      setError('Please select a supplier.');
      return;
    }

    if (items.length === 0) {
      setError('Add at least one product.');
      return;
    }

    const amountPaid = Number(form.amountPaid);
    const shippingCost = Number(form.shippingCost);
    const otherCost = Number(form.otherCost);

    if (
      !Number.isFinite(amountPaid) ||
      amountPaid < 0 ||
      amountPaid > total ||
      !Number.isFinite(shippingCost) ||
      shippingCost < 0 ||
      !Number.isFinite(otherCost) ||
      otherCost < 0
    ) {
      setError('Please check the purchase amounts.');
      return;
    }

    try {
      await onSave({
        supplierId: form.supplierId,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitCost: item.unitCost,
        })),
        shippingCost,
        otherCost,
        amountPaid,
        expectedDate: form.expectedDate || null,
        notes: form.notes,
      });
    } catch (err) {
      setError(err.message || 'Unable to create purchase.');
    }
  };

  return (
    <Modal
      title="Create purchase order"
      subtitle="Add supplier, products and purchase costs"
      onClose={onClose}
      size="max-w-3xl"
    >
      <form onSubmit={submit} className="space-y-5 p-5">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink">Supplier *</span>
          <select
            name="supplierId"
            value={form.supplierId}
            onChange={update}
            required
            className={selectClass}
          >
            <option value="">Select supplier</option>
            {suppliers
              .filter((supplier) => supplier.status === 'active')
              .map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
          </select>
        </label>

        <div className="rounded-md border border-line p-4">
          <h3 className="mb-3 text-sm font-semibold text-ink">Add products</h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-ink">Product</span>
              <select
                name="productId"
                value={form.productId}
                onChange={(event) => {
                  const product = products.find(
                    (item) => String(item.id) === event.target.value,
                  );

                  setForm((current) => ({
                    ...current,
                    productId: event.target.value,
                    unitCost: product ? String(product.price || '') : '',
                  }));
                }}
                className={selectClass}
              >
                <option value="">Select product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-medium text-ink">Quantity</span>
              <input
                type="number"
                name="quantity"
                min="1"
                step="1"
                value={form.quantity}
                onChange={update}
                className={inputClass}
              />
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-medium text-ink">Unit purchase cost</span>
              <input
                type="number"
                name="unitCost"
                min="0"
                step="0.01"
                value={form.unitCost}
                onChange={update}
                placeholder="0.00"
                className={inputClass}
              />
            </label>
          </div>

          <button
            type="button"
            onClick={addItem}
            disabled={!selectedProduct}
            className={`${adminButton.secondary} mt-3`}
          >
            <Plus className="h-4 w-4" />
            Add product
          </button>

          {items.length > 0 && (
            <div className="mt-4 divide-y divide-line border-t border-line">
              {items.map((item) => (
                <div key={item.productId} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted">
                      {formatPrice(item.unitCost)} per unit
                    </p>
                  </div>

                  <label className="w-20">
                    <span className="mb-1 block text-[10px] text-muted">Quantity</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={item.quantity}
                      onChange={(event) =>
                        updateItem(item.productId, 'quantity', event.target.value)
                      }
                      className="h-9 w-full rounded border border-line bg-card px-2 text-sm text-ink"
                    />
                  </label>

                  <p className="w-24 text-right text-[13px] font-semibold text-ink">
                    {formatPrice(item.quantity * item.unitCost)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    aria-label={`Remove ${item.productName}`}
                    className="rounded p-2 text-red-500 hover:bg-red-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className="mb-1.5 block text-xs font-medium text-ink">Shipping cost</span>
            <input
              type="number"
              name="shippingCost"
              min="0"
              step="0.01"
              value={form.shippingCost}
              onChange={update}
              className={inputClass}
            />
          </label>

          <label>
            <span className="mb-1.5 block text-xs font-medium text-ink">Other costs</span>
            <input
              type="number"
              name="otherCost"
              min="0"
              step="0.01"
              value={form.otherCost}
              onChange={update}
              className={inputClass}
            />
          </label>

          <label>
            <span className="mb-1.5 block text-xs font-medium text-ink">Amount paid</span>
            <input
              type="number"
              name="amountPaid"
              min="0"
              max={total}
              step="0.01"
              value={form.amountPaid}
              onChange={update}
              className={inputClass}
            />
          </label>

          <label>
            <span className="mb-1.5 block text-xs font-medium text-ink">Expected delivery</span>
            <input
              type="date"
              name="expectedDate"
              value={form.expectedDate}
              onChange={update}
              className={inputClass}
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink">Notes</span>
          <textarea
            name="notes"
            rows={3}
            maxLength={1000}
            value={form.notes}
            onChange={update}
            className="w-full rounded-md border border-line bg-card p-3 text-[13px] text-ink outline-none focus:border-gold"
          />
        </label>

        <div className="rounded-md bg-page p-4">
          <div className="flex justify-between text-sm text-muted">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm text-muted">
            <span>Additional costs</span>
            <span>{formatPrice(Number(form.shippingCost || 0) + Number(form.otherCost || 0))}</span>
          </div>
          <div className="mt-3 flex justify-between border-t border-line pt-3 text-base font-semibold text-ink">
            <span>Purchase total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm text-muted">
            <span>Remaining balance</span>
            <span>{formatPrice(Math.max(0, total - Number(form.amountPaid || 0)))}</span>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={saving || items.length === 0} className={adminButton.primary}>
            {saving ? 'Creating...' : 'Create purchase'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ReceiveModal({ purchase, onClose, onSave, saving }) {
  const [quantities, setQuantities] = useState(() =>
    Object.fromEntries(
      purchase.items.map((item) => [
        item.productId,
        Math.max(0, item.quantity - item.receivedQuantity),
      ]),
    ),
  );
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    const items = Object.entries(quantities)
      .filter(([, quantity]) => Number(quantity) > 0)
      .map(([productId, quantity]) => ({
        productId: Number(productId),
        quantity: Number(quantity),
      }));

    if (!items.length) {
      setError('Enter at least one quantity to receive.');
      return;
    }

    try {
      await onSave(items);
    } catch (err) {
      setError(err.message || 'Unable to receive stock.');
    }
  };

  return (
    <Modal
      title="Receive products"
      subtitle={`Purchase ${purchase.purchaseNumber}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4 p-5">
        {purchase.items.map((item) => {
          const remaining = item.quantity - item.receivedQuantity;

          return (
            <div key={item.productId} className="flex items-center gap-3 border-b border-line pb-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">{item.productName}</p>
                <p className="text-xs text-muted">
                  Ordered: {item.quantity} · Received: {item.receivedQuantity} · Remaining: {remaining}
                </p>
              </div>
              <label className="w-24">
                <span className="mb-1 block text-[10px] text-muted">Receive now</span>
                <input
                  type="number"
                  min="0"
                  max={remaining}
                  step="1"
                  disabled={remaining <= 0}
                  value={quantities[item.productId] ?? 0}
                  onChange={(event) =>
                    setQuantities((current) => ({
                      ...current,
                      [item.productId]: event.target.value,
                    }))
                  }
                  className="h-9 w-full rounded border border-line bg-card px-2 text-sm text-ink disabled:opacity-50"
                />
              </label>
            </div>
          );
        })}

        {error && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={adminButton.primary}>
            {saving ? 'Receiving...' : 'Confirm received stock'}
          </button>
        </div>
      </form>
    </Modal>
  );
}


function PaymentModal({ purchase, onClose, onSave, saving }) {
  const today = new Date();
  const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  const [form, setForm] = useState({
    amount: '',
    paymentMethod: 'cash',
    paidAt: localDate,
    referenceNumber: '',
    accountName: '',
    paymentNotes: '',
  });

  const [error, setError] = useState('');

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    const value = Number(form.amount);

    if (!Number.isFinite(value) || value <= 0 || value > purchase.balanceDue) {
      setError('Enter an amount within the remaining balance.');
      return;
    }

    if (!form.paidAt || Number.isNaN(new Date(form.paidAt).getTime())) {
      setError('Select a valid payment date.');
      return;
    }

    try {
      await onSave({
        amount: value,
        paymentMethod: form.paymentMethod,
        paidAt: form.paidAt,
        referenceNumber: form.referenceNumber.trim(),
        accountName: form.accountName.trim(),
        paymentNotes: form.paymentNotes.trim(),
      });
    } catch (err) {
      setError(err.message || 'Unable to record payment.');
    }
  };

  return (
    <Modal
      title="Record supplier payment"
      subtitle={purchase.purchaseNumber}
      onClose={onClose}
      size="max-w-lg"
    >
      <form onSubmit={submit} className="space-y-4 p-5">
        <div className="rounded-md bg-page p-4 text-sm">
          <div className="flex justify-between text-muted">
            <span>Purchase total</span>
            <span>{formatPrice(purchase.total)}</span>
          </div>
          <div className="mt-2 flex justify-between text-muted">
            <span>Already paid</span>
            <span>{formatPrice(purchase.amountPaid)}</span>
          </div>
          <div className="mt-3 flex justify-between border-t border-line pt-3 font-semibold text-ink">
            <span>Balance due</span>
            <span>{formatPrice(purchase.balanceDue)}</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-ink">
              Payment amount *
            </span>
            <input
              type="number"
              name="amount"
              min="0.01"
              max={purchase.balanceDue}
              step="0.01"
              value={form.amount}
              onChange={update}
              placeholder="Enter payment amount"
              className={inputClass}
              required
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-ink">
              Payment method *
            </span>
            <select
              name="paymentMethod"
              value={form.paymentMethod}
              onChange={update}
              className={selectClass}
              required
            >
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="cheque">Cheque</option>
              <option value="online">Online payment</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-ink">
              Payment date *
            </span>
            <input
              type="date"
              name="paidAt"
              value={form.paidAt}
              onChange={update}
              className={inputClass}
              required
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-ink">
              Reference number
            </span>
            <input
              type="text"
              name="referenceNumber"
              value={form.referenceNumber}
              onChange={update}
              placeholder="e.g. TXN-001"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-ink">
              Account name
            </span>
            <input
              type="text"
              name="accountName"
              value={form.accountName}
              onChange={update}
              placeholder="e.g. Business account"
              className={inputClass}
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink">
            Payment notes
          </span>
          <textarea
            name="paymentNotes"
            rows={3}
            maxLength={500}
            value={form.paymentNotes}
            onChange={update}
            placeholder="Add payment remarks..."
            className="w-full rounded-md border border-line bg-card p-3 text-[13px] text-ink outline-none focus:border-gold"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={adminButton.primary}>
            {saving ? 'Saving...' : 'Record payment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}


export default function AdminPurchases() {
  const { products } = useShop();

  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [receiving, setReceiving] = useState(null);
  const [paying, setPaying] = useState(null);
  // platform = LUXORA's own purchases (payables); store_owner = Store Owners buying from suppliers.
  const [scope, setScope] = useState('platform');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [purchaseData, supplierData] = await Promise.all([
        api.get(`/admin/purchases?buyerType=${scope}`),
        api.get('/admin/suppliers'),
      ]);

      setPurchases(purchaseData.purchases || []);
      setSuppliers(supplierData.suppliers || []);
    } catch (err) {
      setError(err.message || 'Unable to load purchase records.');
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(() => ({
    all: purchases.length,
    ordered: purchases.filter((item) =>
      ['ordered', 'partially_received'].includes(item.status),
    ).length,
    received: purchases.filter((item) => item.status === 'received').length,
    unpaid: purchases.filter((item) => item.balanceDue > 0 && item.status !== 'cancelled').length,
  }), [purchases]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return purchases.filter((item) => {
      const matchesStatus =
        status === 'all' ||
        (status === 'ordered'
          ? ['ordered', 'partially_received'].includes(item.status)
          : status === 'unpaid'
            ? item.balanceDue > 0 && item.status !== 'cancelled'
            : item.status === status);

      const matchesSearch =
        !search ||
        [
          item.purchaseNumber,
          item.supplierName,
          item.status,
          item.paymentStatus,
        ].some((value) => String(value || '').toLowerCase().includes(search));

      return matchesStatus && matchesSearch;
    });
  }, [purchases, query, status]);

  const totals = useMemo(() => ({
    purchaseValue: purchases
      .filter((item) => item.status !== 'cancelled')
      .reduce((sum, item) => sum + Number(item.total || 0), 0),
    paid: purchases.reduce((sum, item) => sum + Number(item.amountPaid || 0), 0),
    payable: purchases
      .filter((item) => item.status !== 'cancelled')
      .reduce((sum, item) => sum + Number(item.balanceDue || 0), 0),
  }), [purchases]);

  const createPurchase = async (payload) => {
    setSaving(true);
    try {
      await api.post('/admin/purchases', payload);
      setShowCreate(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const receiveStock = async (items) => {
    setSaving(true);
    try {
      await api.post(`/admin/purchases/${receiving.id}/receive`, { items });
      setReceiving(null);
      await loadData();
    } finally {
      setSaving(false);
    }
  };


const recordPayment = async (paymentData) => {
  setSaving(true);
  try {
    await api.patch(
      `/admin/purchases/${paying.id}/payment`,
      paymentData,
    );

    setPaying(null);
    await loadData();
  } finally {
    setSaving(false);
  }
};


  const cancelPurchase = async (purchase) => {
    const confirmed = window.confirm(
      `Cancel purchase ${purchase.purchaseNumber}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      await api.patch(`/admin/purchases/${purchase.id}/cancel`, {});
      await loadData();
    } catch (err) {
      window.alert(err.message || 'Unable to cancel purchase.');
    }
  };

  return (
    <>
      <title>{`Purchases | ${BRAND.name} Admin`}</title>

      <AdminPageHeader
        title="Purchase Management"
        description="Manage supplier orders, incoming stock and purchase payments."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className={adminButton.primary}
          >
            <Plus className="h-4 w-4" />
            New purchase
          </button>
        }
      />

      <div className="mb-4 inline-flex rounded-md border border-line bg-card p-1" role="tablist" aria-label="Purchase type">
        {[
          { value: 'platform', label: 'LUXORA purchases' },
          { value: 'store_owner', label: 'Store Owner purchases' },
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={scope === option.value}
            onClick={() => setScope(option.value)}
            className={`rounded px-3 py-1.5 text-[13px] font-medium ${scope === option.value ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {scope === 'store_owner' && (
        <p className="mb-4 text-[12.5px] text-muted">
          Store Owners buy from suppliers directly and manage receiving and payment in the Seller Portal. These are shown here for oversight only and are not part of LUXORA’s books.
        </p>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Purchase value', value: totals.purchaseValue, icon: ClipboardList },
          { label: 'Total paid', value: totals.paid, icon: CheckCircle2 },
          { label: 'Supplier payable', value: totals.payable, icon: AlertCircle },
          { label: 'Open orders', value: counts.ordered, icon: Truck, count: true },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <Panel key={item.label} bodyClassName="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sand text-olive">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted">{item.label}</p>
                <p className="mt-1 truncate text-lg font-semibold text-ink">
                  {item.count ? item.value : formatPrice(item.value)}
                </p>
              </div>
            </Panel>
          );
        })}
      </div>

      <Panel bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search purchase number or supplier"
              aria-label="Search purchases"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink outline-none focus:border-gold"
            />
          </div>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter purchases"
            className={`${selectClass} lg:w-52`}
          >
            <option value="all">All purchases ({counts.all})</option>
            <option value="ordered">Open orders ({counts.ordered})</option>
            <option value="received">Received ({counts.received})</option>
            <option value="unpaid">Outstanding ({counts.unpaid})</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>
            <button type="button" onClick={loadData} className={adminButton.secondary}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted">
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Loading purchases...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title={purchases.length ? 'No matching purchases' : 'No purchases yet'}
            text={
              purchases.length
                ? 'Try another search or filter.'
                : 'Create your first purchase order to record incoming stock.'
            }
          >
            {purchases.length === 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className={adminButton.primary}
              >
                <Plus className="h-4 w-4" />
                Create purchase
              </button>
            )}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-[13px]">
              <thead className="bg-page/60 text-[11px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Purchase</th>
                  <th className="px-3 py-3 font-medium">Supplier</th>
                  <th className="px-3 py-3 font-medium">Order date</th>
                  <th className="px-3 py-3 text-right font-medium">Total</th>
                  <th className="px-3 py-3 font-medium">Order status</th>
                  <th className="px-3 py-3 font-medium">Payment</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {filtered.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-page/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{purchase.purchaseNumber}</p>
                      <p className="mt-1 text-xs text-muted">
                        {purchase.items?.length || 0} product(s)
                      </p>
                    </td>

                    <td className="px-3 py-4 text-ink">
                      {purchase.supplierName || purchase.supplier?.name || '—'}
                      {purchase.buyerType === 'store_owner' && (
                        <p className="mt-1 text-[11px] text-muted">
                          Buyer: {purchase.buyerContact?.storeName || purchase.buyerName || 'Store Owner'}
                        </p>
                      )}
                    </td>

                    <td className="px-3 py-4 text-muted">
                      {purchase.orderDate
                        ? new Date(purchase.orderDate).toLocaleDateString()
                        : '—'}
                    </td>

                    <td className="px-3 py-4 text-right font-semibold text-ink">
                      {formatPrice(purchase.total)}
                      {purchase.balanceDue > 0 && (
                        <p className="mt-1 text-[11px] font-normal text-muted">
                          Due: {formatPrice(purchase.balanceDue)}
                        </p>
                      )}
                    </td>

                    <td className="px-3 py-4">
                      <StatusBadge status={purchase.status} />
                      {purchase.fulfillmentStatus && !['received', 'cancelled'].includes(purchase.status) && (
                        <p className="mt-1 text-[11px] capitalize text-muted">Supplier: {purchase.fulfillmentStatus}</p>
                      )}
                    </td>

                    <td className="px-3 py-4">
                      <StatusBadge status={purchase.paymentStatus} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {purchase.buyerType === 'store_owner' && (
                          <span className="text-[11px] text-muted">Managed by Store Owner</span>
                        )}
                        {purchase.buyerType !== 'store_owner' && !['received', 'cancelled'].includes(purchase.status) && (
                          <button
                            type="button"
                            onClick={() => setReceiving(purchase)}
                            className="rounded-md border border-line px-2.5 py-2 text-xs font-medium text-ink hover:bg-page"
                          >
                            Receive
                          </button>
                        )}

                        {purchase.buyerType !== 'store_owner' && purchase.balanceDue > 0 && purchase.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => setPaying(purchase)}
                            className="rounded-md border border-line px-2.5 py-2 text-xs font-medium text-olive hover:bg-olive/10"
                          >
                            Pay
                          </button>
                        )}

                        {purchase.buyerType !== 'store_owner' && purchase.status === 'ordered' && purchase.amountPaid === 0 && (
                          <button
                            type="button"
                            onClick={() => cancelPurchase(purchase)}
                            className="rounded-md px-2 py-2 text-xs text-red-600 hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {showCreate && (
        <PurchaseForm
          suppliers={suppliers}
          products={products}
          onClose={() => setShowCreate(false)}
          onSave={createPurchase}
          saving={saving}
        />
      )}

      {receiving && (
        <ReceiveModal
          purchase={receiving}
          onClose={() => setReceiving(null)}
          onSave={receiveStock}
          saving={saving}
        />
      )}

      {paying && (
        <PaymentModal
          purchase={paying}
          onClose={() => setPaying(null)}
          onSave={recordPayment}
          saving={saving}
        />
      )}
    </>
  );
}
