import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  LockKeyhole,
  PackageCheck,
  Pencil,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { api } from '../../services/api';

const STATUS_STYLES = {
  requested: 'bg-amber-100 text-amber-700',
  approved: 'bg-blue-100 text-blue-700',
  rejected: 'bg-red-100 text-red-700',
  received: 'bg-green-100 text-green-700',
  refunded: 'bg-purple-100 text-purple-700',
};

const getAllowedStatuses = (currentStatus) => {
  if (currentStatus === 'requested') return ['approved', 'rejected'];
  if (currentStatus === 'approved' ) return ['requested', 'rejected'];
  if (currentStatus === 'rejected') return ['requested'];
  return [];
};

const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

export default function AdminReturns() {
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [notes, setNotes] = useState({});
  const [refundReferences, setRefundReferences] = useState({});
  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [editingStatusId, setEditingStatusId] = useState('');
  const [editingStatus, setEditingStatus] = useState('');
  const [editingNote, setEditingNote] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = status === 'all' ? '' : `?status=${encodeURIComponent(status)}`;
      const data = await api.get(`/admin/returns${params}`);

      setRequests(data.requests || []);
      setSummary(data.summary || []);
    } catch (err) {
      setError(err.message || 'Unable to load return requests.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const updateRequest = async (id, nextStatus, adminNoteOverride) => {
    if (!nextStatus) {
      setError('Please select a new status.');
      return;
    }

    setBusyId(id);
    setError('');
    setMessage('');

    try {
      await api.patch(`/admin/returns/${id}`, {
        status: nextStatus,
        adminNote: adminNoteOverride ?? notes[id] ?? '',
      });

      setMessage(`Return request ${nextStatus} successfully.`);
      setEditingStatusId('');
      setEditingStatus('');
      setEditingNote('');
      await fetchReturns();
    } catch (err) {
      setError(err.message || 'Unable to update return request.');
    } finally {
      setBusyId('');
    }
  };

  const markReceived = async (id) => {
    setBusyId(id);
    setError('');
    setMessage('');

    try {
      await api.patch(`/admin/returns/${id}/received`);
      setMessage('Returned items marked as received. Refund is pending.');
      await fetchReturns();
    } catch (err) {
      setError(err.message || 'Unable to update return request.');
    } finally {
      setBusyId('');
    }
  };

  const recordRefund = async (id) => {
    const reference = String(refundReferences[id] || '').trim();

    if (!reference) {
      setError('Please enter the refund reference.');
      return;
    }

    setBusyId(id);
    setError('');
    setMessage('');

    try {
      await api.patch(`/admin/returns/${id}/refund-recorded`, {
        reference,
      });

      setMessage('Refund record saved successfully.');
      await fetchReturns();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to record refund.');
    } finally {
      setBusyId('');
    }
  };

  const getCount = (key) =>
    summary.find((item) => item._id === key)?.count || 0;

  const openStatusEditor = (request) => {
    setEditingStatusId(request._id);
    setEditingStatus('');
    setEditingNote(notes[request._id] || request.adminNote || '');
    setError('');
  };

  const closeStatusEditor = () => {
    if (busyId) return;
    setEditingStatusId('');
    setEditingStatus('');
    setEditingNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            Returns & Refunds
          </h1>
          <p className="mt-1 text-sm text-muted">
            Review customer return requests and manage their status.
          </p>
        </div>

        <button
          onClick={fetchReturns}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink hover:bg-sand disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        { [
          { label: 'Pending Requests', value: getCount('requested') },
          { label: 'Approved', value: getCount('approved') },
          { label: 'Rejected', value: getCount('rejected') },
          { label: 'Items Received', value: getCount('received') },
          { label: 'Refunded', value: getCount('refunded') },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-line bg-card p-4">
            <p className="text-sm text-muted">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-ink">Return Requests</h2>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-line bg-card px-4 py-2.5 text-sm text-ink outline-none"
        >
          <option value="all">All Requests</option>
          <option value="requested">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="received">Received</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center rounded-2xl border border-line bg-card p-12">
          <LoaderCircle className="animate-spin text-muted" size={28} />
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-12 text-center">
          <RotateCcw className="mx-auto text-muted" size={32} />
          <p className="mt-3 font-medium text-ink">No return requests found</p>
          <p className="mt-1 text-sm text-muted">
            Customer return requests will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => {
            const expanded = expandedId === request._id;
            const busy = busyId === request._id;

            return (
              <div
                key={request._id}
                className="overflow-hidden rounded-2xl border border-line bg-card"
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">
                        {request.returnNumber}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS_STYLES[request.status] || 'bg-sand text-ink'}`}>
                        {request.status}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-muted">
                      Order: <span className="font-medium text-ink">{request.orderId}</span>
                    </p>
                    <p className="text-sm text-muted">{request.customerEmail}</p>
                    <p className="mt-1 text-sm font-medium text-ink">
                      Suggested refund: {money(request.refundAmount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {getAllowedStatuses(request.status).length > 0 ? (
                      <button
                        type="button"
                        onClick={() => openStatusEditor(request)}
                        disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-olive px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                      >
                        <Pencil size={16} />
                        Edit Status
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Received and refunded returns cannot be status-edited"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-sand px-3 py-2 text-sm font-medium text-muted opacity-70"
                      >
                        <LockKeyhole size={16} />
                        Status Locked
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? '' : request._id)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-ink hover:bg-sand"
                    >
                      {expanded ? 'Hide Details' : 'View Details'}
                      {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-4 border-t border-line bg-page/50 p-4">
                    <div>
                      <p className="text-sm font-semibold text-ink">Return Reason</p>
                      <p className="mt-1 text-sm text-muted">{request.reason}</p>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-line text-muted">
                            <th className="py-2 pr-3">Product</th>
                            <th className="py-2 pr-3">Quantity</th>
                            <th className="py-2 pr-3">Unit Price</th>
                            <th className="py-2">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {request.items?.map((item, index) => (
                            <tr key={`${item.productId}-${index}`} className="border-b border-line/70">
                              <td className="py-3 pr-3 font-medium text-ink">{item.name}</td>
                              <td className="py-3 pr-3 text-muted">{item.quantity}</td>
                              <td className="py-3 pr-3 text-muted">{money(item.unitPrice)}</td>
                              <td className="py-3 text-ink">
                                {money(item.quantity * item.unitPrice)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {request.adminNote && (
                      <p className="text-sm text-muted">
                        Admin note: {request.adminNote}
                      </p>
                    )}

                    {request.history?.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold text-ink">Status History</p>
                        <div className="mt-2 space-y-2">
                          {[...request.history].reverse().map((entry, index) => (
                            <div key={`${entry.at || 'history'}-${index}`} className="rounded-xl border border-line bg-card p-3 text-sm">
                              <p className="font-medium text-ink capitalize">
                                {(entry.previousStatus || 'requested') + ' → ' + (entry.newStatus || entry.status)}
                              </p>
                              <p className="mt-1 text-muted">{entry.note}</p>
                              {entry.at && (
                                <p className="mt-1 text-xs text-muted">
                                  {new Date(entry.at).toLocaleString()}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {request.status === 'requested' && (
                      <div className="space-y-3">
                        <textarea
                          value={notes[request._id] || ''}
                          onChange={(e) =>
                            setNotes((prev) => ({
                              ...prev,
                              [request._id]: e.target.value,
                            }))
                          }
                          placeholder="Optional admin note..."
                          rows={2}
                          className="w-full rounded-xl border border-line bg-card p-3 text-sm text-ink outline-none focus:border-olive"
                        />

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={selectedStatuses[request._id] || ''}
                            onChange={(e) =>
                              setSelectedStatuses((prev) => ({
                                ...prev,
                                [request._id]: e.target.value,
                              }))
                            }
                            className="rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-ink outline-none"
                          >
                            <option value="">Change Status</option>
                            {getAllowedStatuses(request.status).map((nextStatus) => (
                              <option key={nextStatus} value={nextStatus} className="capitalize">
                                {nextStatus}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => updateRequest(request._id, selectedStatuses[request._id])}
                            disabled={busy || !selectedStatuses[request._id]}
                            className="rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => updateRequest(request._id, 'approved')}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                          >
                            <Check size={16} />
                            Approve
                          </button>
                          <button
                            onClick={() => updateRequest(request._id, 'rejected')}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                          >
                            <X size={16} />
                            Reject
                          </button>
                        </div>
                      </div>
                    )}

                    {request.status === 'approved' && (
                      <div className="space-y-3">
                        <textarea
                          value={notes[request._id] || ''}
                          onChange={(e) =>
                            setNotes((prev) => ({
                              ...prev,
                              [request._id]: e.target.value,
                            }))
                          }
                          placeholder="Optional admin note..."
                          rows={2}
                          className="w-full rounded-xl border border-line bg-card p-3 text-sm text-ink outline-none focus:border-olive"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={selectedStatuses[request._id] || ''}
                            onChange={(e) => setSelectedStatuses((prev) => ({ ...prev, [request._id]: e.target.value }))}
                            className="rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-ink outline-none"
                          >
                            <option value="">Change Status</option>
                            {getAllowedStatuses(request.status).map((nextStatus) => (
                              <option key={nextStatus} value={nextStatus} className="capitalize">{nextStatus}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => updateRequest(request._id, selectedStatuses[request._id])}
                            disabled={busy || !selectedStatuses[request._id]}
                            className="rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => markReceived(request._id)}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                          >
                            <PackageCheck size={16} />
                            Mark Items Received
                          </button>
                        </div>
                      </div>
                    )}

                    {request.status === 'rejected' && (
                      <div className="space-y-3">
                        <textarea
                          value={notes[request._id] || ''}
                          onChange={(e) =>
                            setNotes((prev) => ({
                              ...prev,
                              [request._id]: e.target.value,
                            }))
                          }
                          placeholder="Optional admin note before reopening..."
                          rows={2}
                          className="w-full rounded-xl border border-line bg-card p-3 text-sm text-ink outline-none focus:border-olive"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={selectedStatuses[request._id] || ''}
                            onChange={(e) => setSelectedStatuses((prev) => ({ ...prev, [request._id]: e.target.value }))}
                            className="rounded-xl border border-line bg-card px-3 py-2.5 text-sm text-ink outline-none"
                          >
                            <option value="">Change Status</option>
                            {getAllowedStatuses(request.status).map((nextStatus) => (
                              <option key={nextStatus} value={nextStatus} className="capitalize">{nextStatus}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => updateRequest(request._id, selectedStatuses[request._id])}
                            disabled={busy || !selectedStatuses[request._id]}
                            className="rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink disabled:opacity-50"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    )}

                    {(request.status === 'received' || request.status === 'refunded') && (
                      <div className="space-y-3">
                        <p className="text-sm font-medium text-ink">
                          Refund status: <span className="capitalize">{request.refundStatus}</span>
                        </p>

                        {request.refundStatus === 'pending' && (
                          <>
                            <input
                              type="text"
                              value={refundReferences[request._id] || ''}
                              onChange={(e) =>
                                setRefundReferences((prev) => ({
                                  ...prev,
                                  [request._id]: e.target.value,
                                }))
                              }
                              placeholder="Enter refund transaction/reference ID"
                              className="w-full rounded-xl border border-line bg-card p-3 text-sm text-ink outline-none focus:border-olive"
                            />

                            <button
                              onClick={() => recordRefund(request._id)}
                              disabled={busy}
                              className="rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                            >
                              Record Refund
                            </button>
                          </>
                        )}

                        {request.refundStatus === 'refunded' && (
                          <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                            <p className="font-medium">Refund recorded</p>
                            <p className="mt-1">Reference: {request.refundReference}</p>
                            <p>
                              Recorded:{' '}
                              {request.refundRecordedAt
                                ? new Date(request.refundRecordedAt).toLocaleString()
                                : 'N/A'}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {busy && (
                      <p className="flex items-center gap-2 text-sm text-muted">
                        <LoaderCircle size={15} className="animate-spin" />
                        Updating...
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editingStatusId && (() => {
        const editingRequest = requests.find((request) => request._id === editingStatusId);
        const allowedStatuses = editingRequest ? getAllowedStatuses(editingRequest.status) : [];

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl border border-line bg-card p-5 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-ink">Edit Return Status</h3>
                  <p className="mt-1 text-sm text-muted">
                    {editingRequest?.returnNumber} · Current status: <span className="capitalize">{editingRequest?.status}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeStatusEditor}
                  disabled={Boolean(busyId)}
                  className="rounded-lg p-1 text-muted hover:bg-sand disabled:opacity-50"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-ink">New status</label>
                  <select
                    value={editingStatus}
                    onChange={(e) => setEditingStatus(e.target.value)}
                    className="w-full rounded-xl border border-line bg-card px-3 py-3 text-sm text-ink outline-none focus:border-olive"
                  >
                    <option value="">Select an allowed status</option>
                    {allowedStatuses.map((nextStatus) => (
                      <option key={nextStatus} value={nextStatus} className="capitalize">
                        {nextStatus}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-ink">Admin note</label>
                  <textarea
                    value={editingNote}
                    onChange={(e) => setEditingNote(e.target.value)}
                    placeholder="Add an admin note..."
                    rows={3}
                    maxLength={500}
                    className="w-full rounded-xl border border-line bg-card p-3 text-sm text-ink outline-none focus:border-olive"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeStatusEditor}
                    disabled={Boolean(busyId)}
                    className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink hover:bg-sand disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => updateRequest(editingStatusId, editingStatus, editingNote)}
                    disabled={Boolean(busyId) || !editingStatus}
                    className="inline-flex items-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {busyId === editingStatusId && <LoaderCircle size={16} className="animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
