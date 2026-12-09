import { useState } from 'react';
import { RotateCcw, LoaderCircle, X, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';

export default function ReturnRequestForm({ order, onClose, onSubmitted }) {
  const [selectedItems, setSelectedItems] = useState({});
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const items = order?.items || [];

  const toggleItem = (id, checked) => {
    setSelectedItems((prev) => ({
      ...prev,
      [id]: checked
        ? { quantity: 1, reason: '' }
        : undefined,
    }));
  };

  const updateItem = (id, field, value) => {
    setSelectedItems((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value,
      },
    }));
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    setError('');

    const requestedItems = items
      .filter((item) => selectedItems[item.id])
      .map((item) => ({
        productId: item.id,
        quantity: Number(selectedItems[item.id].quantity),
        reason: selectedItems[item.id].reason || '',
      }));

    if (!requestedItems.length) {
      setError('Please select at least one product.');
      return;
    }

    if (!reason.trim()) {
      setError('Please provide a reason for the return.');
      return;
    }

    const invalidQuantity = requestedItems.some((item) => {
      const orderedItem = items.find(
        (product) => product.id === item.productId
      );

      return (
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > orderedItem.quantity
      );
    });

    if (invalidQuantity) {
      setError('Please enter a valid return quantity.');
      return;
    }

    setLoading(true);

    try {
      await api.post(`/orders/${order.id}/returns`, {
        email: order.contact?.email,
        reason: reason.trim(),
        items: requestedItems,
      });

      setSuccess(true);
      onSubmitted?.();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to submit your return request.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!order) return null;

  if (order.status !== 'delivered' || order.paymentStatus !== 'paid') {
    return (
      <div className="rounded-2xl border border-line bg-card p-5">
        <p className="text-sm text-muted">
          Returns are available only for delivered and paid orders.
        </p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="rounded-2xl border border-line bg-card p-8 text-center">
        <CheckCircle2 size={42} className="mx-auto text-green-600" />
        <h3 className="mt-4 text-lg font-semibold text-ink">
          Request Submitted
        </h3>
        <p className="mt-2 text-sm text-muted">
          Your return request has been submitted successfully.
          Our team will review it.
        </p>
        <button
          onClick={onClose}
          className="mt-5 rounded-xl bg-olive px-5 py-2.5 text-sm font-medium text-white"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submitRequest}
      className="space-y-5 rounded-2xl border border-line bg-card p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <RotateCcw size={20} className="text-olive" />
            <h2 className="text-lg font-semibold text-ink">
              Request a Return
            </h2>
          </div>
          <p className="mt-1 text-sm text-muted">
            Order: {order.id}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted hover:bg-sand"
            aria-label="Close"
          >
            <X size={19} />
          </button>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">
          Select products to return
        </h3>

        {items.map((item) => {
          const selected = Boolean(selectedItems[item.id]);

          return (
            <div
              key={item.id}
              className="rounded-xl border border-line p-3"
            >
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={(e) => toggleItem(item.id, e.target.checked)}
                  className="h-4 w-4 accent-[#65734E]"
                />

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">
                    {item.name}
                  </span>
                  <span className="text-xs text-muted">
                    Ordered quantity: {item.quantity}
                  </span>
                </span>

                <span className="text-sm font-medium text-ink">
                  ${Number(item.price || 0).toFixed(2)}
                </span>
              </label>

              {selected && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-muted">
                      Return quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={item.quantity}
                      value={selectedItems[item.id].quantity}
                      onChange={(e) =>
                        updateItem(item.id, 'quantity', e.target.value)
                      }
                      className="w-full rounded-lg border border-line bg-page px-3 py-2 text-sm text-ink outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-muted">
                      Product-specific reason (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={selectedItems[item.id].reason}
                      onChange={(e) =>
                        updateItem(item.id, 'reason', e.target.value)
                      }
                      placeholder="Optional reason"
                      className="w-full rounded-lg border border-line bg-page px-3 py-2 text-sm text-ink outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-ink">
          Return reason
        </label>
        <textarea
          rows={3}
          maxLength={500}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Please explain why you want to return these products..."
          className="w-full rounded-xl border border-line bg-page p-3 text-sm text-ink outline-none focus:border-olive"
        />
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-olive px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? (
          <>
            <LoaderCircle size={17} className="animate-spin" />
            Submitting...
          </>
        ) : (
          'Submit Return Request'
        )}
      </button>

      <p className="text-xs text-muted">
        Your request will be reviewed by the LUXORA team. Submitting a request
        does not guarantee approval or an immediate refund.
      </p>
    </form>
  );
}
