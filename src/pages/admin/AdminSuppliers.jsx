
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  LoaderCircle,
  Mail,
  Plus,
  Search,
  SearchX,
  Truck,
  X,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  AdminPageHeader,
  EmptyState,
  Panel,
} from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import Pagination from '../../componentscopy/shop/Pagination';
import { BRAND } from '../../data/siteConfig';
import { api } from '../../services/api';
import { Link } from 'react-router';

const PAGE_SIZE = 12;

const EMPTY_FORM = {
  name: '',
  companyName: '',
  contactPerson: '',
  email: '',
  phone: '',
  whatsapp: '',
  website: '',
  address: '',
  city: '',
  province: '',
  country: 'Pakistan',
  taxId: '',
  notes: '',
};

function StatusBadge({ status }) {
  const active = status === 'active';

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
        active ? 'bg-olive/10 text-olive' : 'bg-line text-muted'
      }`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function Popup({ popup, onClose, onConfirm, busy }) {
  if (!popup) return null;

  const isConfirm = popup.type === 'confirm';
  const isSuccess = popup.type === 'success';
  const isError = popup.type === 'error';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-ink/55 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="supplier-popup-title"
        className="w-full max-w-md overflow-hidden rounded-xl border border-line bg-card shadow-2xl"
      >
        <div className="flex items-start gap-3 p-5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              isSuccess
                ? 'bg-olive/10 text-olive'
                : isError
                  ? 'bg-red-50 text-red-600'
                  : 'bg-gold/10 text-gold'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : isError ? (
              <AlertCircle className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="supplier-popup-title"
              className="font-serif text-lg text-ink"
            >
              {popup.title}
            </h2>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-muted">
              {popup.message}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close popup"
            className="rounded-full p-1.5 text-muted hover:bg-page"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex justify-end gap-2 border-t border-line bg-page/50 px-5 py-4">
          {isConfirm && (
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={adminButton.secondary}
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={isConfirm ? onConfirm : onClose}
            disabled={busy}
            className={
              isConfirm
                ? adminButton.primary
                : 'inline-flex items-center justify-center rounded-md bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90'
            }
          >
            {busy ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Please wait...
              </>
            ) : isConfirm ? (
              popup.confirmLabel || 'Confirm'
            ) : (
              'Got it'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function SupplierForm({ supplier, onClose, onSave, saving }) {
  const [form, setForm] = useState(supplier || EMPTY_FORM);
  const [error, setError] = useState('');

  const update = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Supplier name is required.');
      return;
    }

    try {
      await onSave(form);
    } catch (err) {
      setError(err.message || 'Unable to save supplier.');
    }
  };

  const fields = [
    ['name', 'Supplier name', true],
    ['companyName', 'Company name'],
    ['contactPerson', 'Contact person'],
    ['email', 'Email', false, 'email'],
    ['phone', 'Phone'],
    ['whatsapp', 'WhatsApp'],
    ['website', 'Website'],
    ['taxId', 'Tax ID'],
    ['address', 'Address'],
    ['city', 'City'],
    ['province', 'Province'],
    ['country', 'Country'],
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/50 p-3 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="supplier-form-title"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-card shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-card px-5 py-4">
          <div>
            <h2 id="supplier-form-title" className="font-serif text-xl text-ink">
              {supplier ? 'Edit supplier' : 'Add supplier'}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Supplier contact and business information
            </p>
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

        <form onSubmit={submit} className="space-y-5 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(([name, label, required, type]) => (
              <label key={name} className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-ink">
                  {label}{required ? ' *' : ''}
                </span>
                <input
                  name={name}
                  type={type || 'text'}
                  value={form[name] ?? ''}
                  onChange={update}
                  required={required}
                  maxLength={250}
                  className="h-10 w-full rounded-md border border-line bg-card px-3 text-[13px] text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
                />
              </label>
            ))}
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[12px] font-medium text-ink">
              Notes
            </span>
            <textarea
              name="notes"
              value={form.notes}
              onChange={update}
              rows={3}
              maxLength={1000}
              className="w-full rounded-md border border-line bg-card p-3 text-[13px] text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className={adminButton.secondary}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={adminButton.primary}
            >
              {saving ? 'Saving...' : supplier ? 'Save changes' : 'Add supplier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminSuppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activatingId, setActivatingId] = useState(null);
  const [invitingId, setInvitingId] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [popup, setPopup] = useState(null);
  const [popupBusy, setPopupBusy] = useState(false);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await api.get('/admin/suppliers');
      setSuppliers(data.suppliers || []);
    } catch (err) {
      setError(err.message || 'Unable to load suppliers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const counts = useMemo(
    () => ({
      all: suppliers.length,
      active: suppliers.filter((item) => item.status === 'active').length,
      inactive: suppliers.filter((item) => item.status === 'inactive').length,
    }),
    [suppliers],
  );

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return suppliers
      .filter((item) => status === 'all' || item.status === status)
      .filter((item) => {
        if (!search) return true;

        return [
          item.name,
          item.companyName,
          item.contactPerson,
          item.email,
          item.phone,
          item.city,
        ].some((value) => String(value || '').toLowerCase().includes(search));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [suppliers, query, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const closePopup = () => {
    if (!popupBusy) setPopup(null);
  };

  const saveSupplier = async (form) => {
    setSaving(true);

    try {
      if (editing) {
        const data = await api.patch(`/admin/suppliers/${editing.id}`, form);
        setSuppliers((current) =>
          current.map((item) =>
            item.id === editing.id ? data.supplier : item,
          ),
        );
      } else {
        const data = await api.post('/admin/suppliers', form);
        setSuppliers((current) => [data.supplier, ...current]);
      }

      setShowForm(false);
      setEditing(null);
      setPage(1);
    } finally {
      setSaving(false);
    }
  };

  const deactivateSupplier = (supplier) => {
    setPopup({
      type: 'confirm',
      title: 'Deactivate supplier?',
      message: `${supplier.name} will be deactivated and will no longer be able to access the Supplier Portal. The supplier record will remain in your records.`,
      confirmLabel: 'Deactivate',
      action: async () => {
        const data = await api.delete(`/admin/suppliers/${supplier.id}`);

        setSuppliers((current) =>
          current.map((item) =>
            item.id === supplier.id ? data.supplier : item,
          ),
        );

        setPopup({
          type: 'success',
          title: 'Supplier deactivated',
          message: `${supplier.name} has been deactivated successfully.`,
        });
      },
    });
  };

  const activateSupplier = async (supplier) => {
    setActivatingId(supplier.id);

    try {
      const data = await api.patch(
        `/admin/suppliers/${supplier.id}`,
        { status: 'active' },
      );

      setSuppliers((current) =>
        current.map((item) =>
          item.id === supplier.id ? data.supplier : item,
        ),
      );

      setPopup({
        type: 'success',
        title: 'Supplier activated',
        message: `${supplier.name} has been activated successfully.`,
      });
    } catch (err) {
      setPopup({
        type: 'error',
        title: 'Unable to activate supplier',
        message: err.message || 'Please try again.',
      });
    } finally {
      setActivatingId(null);
    }
  };

  const inviteSupplier = (supplier) => {
    if (supplier.status !== 'active') {
      setPopup({
        type: 'error',
        title: 'Supplier is inactive',
        message: 'Activate this supplier before sending an invitation.',
      });
      return;
    }

    if (!supplier.email?.trim()) {
      setPopup({
        type: 'error',
        title: 'Email required',
        message: 'Please add a valid supplier email address first.',
      });
      return;
    }

    setPopup({
      type: 'confirm',
      title: 'Send supplier invitation?',
      message: `A Supplier Portal invitation will be sent to:\n\n${supplier.email}\n\nThe supplier will receive an email with a link to set their password.`,
      confirmLabel: 'Send invitation',
      action: async () => {
        setInvitingId(supplier.id);

        try {
          const data = await api.post(
            `/admin/suppliers/${supplier.id}/invite`,
            {},
          );

          setPopup({
            type: 'success',
            title: 'Invitation sent',
            message: data.message || `Invitation sent to ${data.email || supplier.email}.`,
          });
        } catch (err) {
          setPopup({
            type: 'error',
            title: 'Invitation failed',
            message: err.message || 'Unable to send supplier invitation.',
          });
        } finally {
          setInvitingId(null);
        }
      },
    });
  };

  const confirmPopupAction = async () => {
    if (!popup?.action) return;

    const action = popup.action;
    setPopupBusy(true);

    try {
      await action();
    } catch (err) {
      setPopup({
        type: 'error',
        title: 'Action failed',
        message: err.message || 'Something went wrong. Please try again.',
      });
    } finally {
      setPopupBusy(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (supplier) => {
    setEditing(supplier);
    setShowForm(true);
  };

  return (
    <>
      <title>{`Suppliers | ${BRAND.name} Admin`}</title>

      <AdminPageHeader
        title="Suppliers"
        description={`${counts.active} active · ${counts.inactive} inactive`}
        actions={
          <button
            type="button"
            onClick={openAdd}
            className={adminButton.primary}
          >
            <Plus className="h-4 w-4" />
            Add supplier
          </button>
        }
      />

      <Panel bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div
            role="group"
            aria-label="Supplier status"
            className="flex rounded-md border border-line bg-page p-1"
          >
            {[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={status === item.value}
                onClick={() => {
                  setStatus(item.value);
                  setPage(1);
                }}
                className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded px-3 text-[13px] font-medium lg:flex-none ${
                  status === item.value
                    ? 'bg-card text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
                <span className="text-[11.5px] text-muted">
                  {counts[item.value]}
                </span>
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, company, email or phone"
              aria-label="Search suppliers"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p role="alert" className="mb-4 text-sm text-red-600">
              {error}
            </p>
            <button
              type="button"
              onClick={loadSuppliers}
              className={adminButton.secondary}
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted">
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Loading suppliers...
          </div>
        ) : visible.length === 0 ? (
          suppliers.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No suppliers yet"
              text="Add your first supplier to start managing supplier records."
            >
              <button
                type="button"
                onClick={openAdd}
                className={adminButton.primary}
              >
                <Plus className="h-4 w-4" />
                Add supplier
              </button>
            </EmptyState>
          ) : (
            <EmptyState
              icon={SearchX}
              title="No matching suppliers"
              text="Try another search or status filter."
            >
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatus('all');
                  setPage(1);
                }}
                className={adminButton.secondary}
              >
                Clear filters
              </button>
            </EmptyState>
          )
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-page/60 text-[12px] uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th className="px-5 py-3 font-medium">Supplier</th>
                    <th className="px-3 py-3 font-medium">Contact</th>
                    <th className="px-3 py-3 font-medium">Location</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {visible.map((supplier) => (
                    <tr key={supplier.id} className="hover:bg-page/60">
                      <td className="max-w-[260px] px-5 py-3">
                        <p className="truncate font-semibold text-ink">
                          {supplier.name}
                        </p>
                        <p className="truncate text-[12px] text-muted">
                          {supplier.companyName || '—'}
                        </p>
                      </td>

                      <td className="px-3 py-3">
                        <p className="text-ink">
                          {supplier.contactPerson || '—'}
                        </p>
                        <p className="text-[12px] text-muted">
                          {supplier.email || supplier.phone || '—'}
                        </p>
                      </td>

                      <td className="px-3 py-3 text-muted">
                        {[supplier.city, supplier.country].filter(Boolean).join(', ') || '—'}
                      </td>

                      <td className="px-3 py-3">
                        <StatusBadge status={supplier.status} />
                      </td>

                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-2">
                          <Link
                            to={`/admin/supplier-products?supplier=${supplier.id}`}
                            className="rounded-md px-2 py-2 text-xs font-medium text-ink hover:bg-sand"
                          >
                            Products
                          </Link>
                          <Link
                            to={`/admin/orders?supplier=${supplier.id}`}
                            className="rounded-md px-2 py-2 text-xs font-medium text-ink hover:bg-sand"
                          >
                            Orders
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(supplier)}
                            aria-label={`Edit ${supplier.name}`}
                            className="rounded-md p-2 text-muted hover:bg-sand hover:text-ink"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => inviteSupplier(supplier)}
                            disabled={
                              supplier.status !== 'active' ||
                              !supplier.email?.trim() ||
                              invitingId === supplier.id
                            }
                            title="Send or resend portal invitation"
                            className="rounded-md px-2 py-1.5 text-[12px] text-blue-600 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <span className="flex items-center gap-1">
                              {invitingId === supplier.id ? (
                                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Mail className="h-3.5 w-3.5" />
                              )}
                              {invitingId === supplier.id ? 'Sending...' : 'Invite'}
                            </span>
                          </button>

                          {supplier.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => deactivateSupplier(supplier)}
                              className="rounded-md px-2 py-1.5 text-[12px] text-red-600 hover:bg-red-50"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => activateSupplier(supplier)}
                              disabled={activatingId === supplier.id}
                              className="rounded-md px-2 py-1.5 text-[12px] text-green-600 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {activatingId === supplier.id ? 'Activating...' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {visible.map((supplier) => (
                <li key={supplier.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {supplier.name}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {supplier.companyName || '—'}
                      </p>
                    </div>
                    <StatusBadge status={supplier.status} />
                  </div>

                  <div className="text-xs text-muted">
                    <p>{supplier.contactPerson || '—'}</p>
                    <p>{supplier.email || supplier.phone || '—'}</p>
                    <p>{[supplier.city, supplier.country].filter(Boolean).join(', ')}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(supplier)}
                      className={adminButton.secondary}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => inviteSupplier(supplier)}
                      disabled={
                        supplier.status !== 'active' ||
                        !supplier.email?.trim() ||
                        invitingId === supplier.id
                      }
                      className="rounded-md border border-line px-3 py-2 text-xs text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {invitingId === supplier.id ? 'Sending...' : 'Invite'}
                    </button>

                    {supplier.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => deactivateSupplier(supplier)}
                        className="rounded-md border border-line px-3 py-2 text-xs text-red-600"
                      >
                        Deactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => activateSupplier(supplier)}
                        disabled={activatingId === supplier.id}
                        className="rounded-md border border-line px-3 py-2 text-xs text-green-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {activatingId === supplier.id ? 'Activating...' : 'Activate'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-col items-center gap-3 border-t border-line px-5 py-4 sm:flex-row sm:justify-between">
              <p className="text-[12.5px] text-muted" role="status">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </Panel>

      {showForm && (
        <SupplierForm
          supplier={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSave={saveSupplier}
          saving={saving}
        />
      )}

      <Popup
        popup={popup}
        onClose={closePopup}
        onConfirm={confirmPopupAction}
        busy={popupBusy}
      />
    </>
  );
}
