import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, Download, LoaderCircle, MailOpen, Search, SearchX, Trash2, X } from 'lucide-react';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import Pagination from '../../componentscopy/shop/Pagination';
import { BRAND } from '../../data/siteConfig';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { deleteSubscriber, fetchSubscribers } from '../../services/emailService';
import { formatOrderDate } from '../../utils/orders';

const PAGE_SIZE = 20;
const DEFAULTS = { status: 'subscribed' };
const STATUS_FILTERS = [
  { value: 'subscribed', label: 'Subscribed' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
  { value: 'all', label: 'All' },
];
const SOURCE_LABELS = { home: 'Home page', blog: 'Blog', footer: 'Footer' };

function filterSubscribers(subscribers, { status, query }) {
  const text = query.trim().toLowerCase();
  return subscribers.filter(
    (subscriber) =>
      (status === 'all' || subscriber.subscribed === (status === 'subscribed')) && (!text || subscriber.email.includes(text)),
  );
}

// A cell starting with = + - or @ could run as a formula in Excel, so it gets a ' in front.
const csvCell = (value) => {
  const cell = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
};

/** Downloads the subscribed emails as a CSV file (for Mailchimp, Brevo or any newsletter tool). */
function downloadCsv(subscribers) {
  const rows = [
    ['email', 'subscribed_on', 'signed_up_from'],
    ...subscribers.map((subscriber) => [subscriber.email, subscriber.createdAt.slice(0, 10), SOURCE_LABELS[subscriber.source] ?? subscriber.source]),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${BRAND.name.toLowerCase()}-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function StatusBadge({ subscriber }) {
  return subscriber.subscribed ? (
    <span className="inline-flex rounded-full bg-olive/10 px-2 py-0.5 text-[11px] font-medium text-olive">Subscribed</span>
  ) : (
    <span className="inline-flex rounded-full bg-line px-2 py-0.5 text-[11px] font-medium text-muted">
      Unsubscribed {subscriber.unsubscribedAt ? formatOrderDate(subscriber.unsubscribedAt) : ''}
    </span>
  );
}

/** Route: /admin/subscribers  (filters in the URL: ?status=all&q=gmail&page=2) */
export default function AdminSubscribers() {
  const { searchParams, updateParams, clearParams } = useUrlFilters(DEFAULTS);
  const [subscribers, setSubscribers] = useState(null); // null while loading
  const [loadError, setLoadError] = useState('');
  const [removing, setRemoving] = useState(null); // subscriber waiting for "Remove?" to be confirmed
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text }

  const load = useCallback(() => {
    setLoadError('');
    return fetchSubscribers()
      .then(setSubscribers)
      .catch((error) => setLoadError(error.message));
  }, []);

  useEffect(() => {
    let active = true;
    fetchSubscribers()
      .then((list) => active && setSubscribers(list))
      .catch((error) => active && setLoadError(error.message));
    return () => {
      active = false;
    };
  }, []);

  const statusParam = searchParams.get('status');
  const status = STATUS_FILTERS.some((item) => item.value === statusParam) ? statusParam : DEFAULTS.status;
  const query = searchParams.get('q') ?? '';

  const list = useMemo(() => subscribers ?? [], [subscribers]);
  const filtered = useMemo(() => filterSubscribers(list, { status, query }), [list, status, query]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const active = list.filter((subscriber) => subscriber.subscribed);

  const confirmRemove = async () => {
    const subscriber = removing;
    setRemoving(null);
    try {
      await deleteSubscriber(subscriber.id);
      setNotice({ type: 'success', text: `${subscriber.email} was removed from the list.` });
    } catch (error) {
      if (error.status !== 404) {
        setNotice({ type: 'error', text: `${subscriber.email} couldn’t be removed. ${error.message}` });
        return;
      }
    }
    setSubscribers((prev) => prev.filter((item) => item.id !== subscriber.id));
  };

  return (
    <>
      <title>{`Subscribers | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Newsletter subscribers"
        description={
          subscribers
            ? `${active.length} subscribed · ${list.length - active.length} unsubscribed`
            : 'People who signed up on the Home page, the Blog or in the footer.'
        }
        actions={
          <button type="button" onClick={() => downloadCsv(active)} disabled={!active.length} className={adminButton.secondary}>
            <Download className="h-4 w-4" />
            Download CSV
          </button>
        }
      />

      {notice && (
        <p
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`mb-5 flex items-center gap-2 rounded-md border px-4 py-3 text-[13px] text-ink ${
            notice.type === 'error' ? 'border-gold/40 bg-gold/10' : 'border-olive/30 bg-olive/10'
          }`}
        >
          {notice.type === 'error' ? (
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          ) : (
            <CircleCheck className="h-4 w-4 shrink-0 text-olive" />
          )}
          {notice.text}
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-card hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      <Panel bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div role="group" aria-label="Show" className="flex rounded-md border border-line bg-page p-1">
            {STATUS_FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={item.value === status}
                onClick={() => updateParams({ status: item.value })}
                className={`flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded px-3 text-[13px] font-medium lg:flex-none ${
                  item.value === status ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => updateParams({ q: event.target.value })}
              placeholder="Search emails"
              aria-label="Search subscribers"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
        </div>

        {loadError ? (
          <EmptyState icon={CircleAlert} title="Subscribers couldn’t be loaded" text={loadError}>
            <button type="button" onClick={load} className={adminButton.secondary}>
              Try again
            </button>
          </EmptyState>
        ) : !subscribers ? (
          <div className="flex justify-center py-16" role="status" aria-label="Loading subscribers">
            <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
          </div>
        ) : visible.length === 0 ? (
          list.length === 0 ? (
            <EmptyState
              icon={MailOpen}
              title="No subscribers yet"
              text="Emails entered in the newsletter forms on the Home page, the Blog and the footer appear here."
            />
          ) : (
            <EmptyState icon={SearchX} title="No matching subscribers" text="Try another search or filter.">
              <button type="button" onClick={clearParams} className={adminButton.secondary}>
                Show subscribed
              </button>
            </EmptyState>
          )
        ) : (
          <>
            <ul className="divide-y divide-line">
              {visible.map((subscriber) => (
                <li key={subscriber.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-ink">{subscriber.email}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                      <span>
                        {formatOrderDate(subscriber.createdAt)} · {SOURCE_LABELS[subscriber.source] ?? subscriber.source}
                      </span>
                      <StatusBadge subscriber={subscriber} />
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRemoving(subscriber)}
                    aria-label={`Remove ${subscriber.email}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="flex flex-col items-center gap-3 border-t border-line px-5 py-4 sm:flex-row sm:justify-between">
              <p className="text-[12.5px] text-muted" role="status">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={(next) => updateParams({ page: String(next) })} />
            </div>
          </>
        )}
      </Panel>

      <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
        New subscribers get a welcome email with the welcome code. To send a newsletter, download the CSV and import it
        into a newsletter tool such as Mailchimp or Brevo — and remove anyone who unsubscribes there from this list too.
      </p>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Remove this subscriber?"
        confirmLabel="Remove subscriber"
        onConfirm={confirmRemove}
        onClose={() => setRemoving(null)}
      >
        {removing?.email} will be deleted from the list completely. If they only asked to stop getting emails, they
        can use the unsubscribe link instead.
      </ConfirmDialog>
    </>
  );
}