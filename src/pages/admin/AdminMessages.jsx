import { useMemo, useState } from 'react';
import { CheckCheck, CircleAlert, CircleCheck, ExternalLink, Inbox, Reply, Search, SearchX, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import Pagination from '../../componentscopy/shop/Pagination';
import { BRAND, CONTACT_TOPICS } from '../../data/siteConfig';
import { useContent } from '../../hooks/useContent';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { MESSAGE_VIEWS, countInView, filterMessages, formatMessageDate, getTopicLabel } from '../../utils/messages';

const PAGE_SIZE = 15;
const DEFAULTS = { view: 'inbox', topic: 'all' };

// Empty list without any search or topic filter.
const EMPTY_VIEWS = {
  inbox: ['Your inbox is empty', 'Archived messages are under “Archived”.'],
  unread: ['All caught up', 'There are no unread messages.'],
  archived: ['Nothing archived', 'Messages you archive appear here.'],
};

/** Route: /admin/messages  (filters in the URL: ?view=unread&topic=order&q=ali&page=2) */
export default function AdminMessages() {
  const { messages, markMessagesRead } = useContent();
  const location = useLocation();
  const { searchParams, updateParams, clearParams } = useUrlFilters(DEFAULTS);
  // { type: 'success' | 'error', text }
  const [notice, setNotice] = useState(() => (location.state?.flash ? { type: 'success', text: location.state.flash } : null));
  const [marking, setMarking] = useState(false);

  const viewParam = searchParams.get('view');
  const view = MESSAGE_VIEWS.some((item) => item.value === viewParam) ? viewParam : DEFAULTS.view;
  const topicParam = searchParams.get('topic');
  const topic = CONTACT_TOPICS.some((item) => item.value === topicParam) ? topicParam : DEFAULTS.topic;
  const query = searchParams.get('q') ?? '';

  const filtered = useMemo(() => filterMessages(messages, { view, topic, query }), [messages, view, topic, query]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const unread = countInView(messages, 'unread');
  const filtering = Boolean(query) || topic !== 'all';
  const [emptyTitle, emptyText] = filtering ? ['No matching messages', 'Try another search or topic.'] : EMPTY_VIEWS[view];

  const markAllRead = async () => {
    setMarking(true);
    try {
      await markMessagesRead(messages.filter((message) => !message.read && !message.archived).map((message) => message.id));
      setNotice({ type: 'success', text: 'All messages are marked as read.' });
    } catch (error) {
      setNotice({ type: 'error', text: `Messages couldn’t be marked as read. ${error.message}` });
    }
    setMarking(false);
  };

  return (
    <>
      <title>{`Messages | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Messages"
        description={unread ? `${unread} unread message${unread === 1 ? '' : 's'}` : 'Messages sent from the Contact page.'}
        actions={
          <button type="button" onClick={markAllRead} disabled={!unread || marking} className={adminButton.secondary}>
            <CheckCheck className="h-4 w-4" />
            Mark all as read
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
            {MESSAGE_VIEWS.map((item) => {
              const active = item.value === view;
              const count = countInView(messages, item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateParams({ view: item.value })}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded px-3 text-[13px] font-medium lg:flex-none ${
                    active ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  <span className="text-[11.5px] text-muted">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => updateParams({ q: event.target.value })}
              placeholder="Search name, email, order or text"
              aria-label="Search messages"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
          <select
            aria-label="Topic"
            value={topic}
            onChange={(event) => updateParams({ topic: event.target.value })}
            className="h-10 rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none"
          >
            <option value="all">All topics</option>
            {CONTACT_TOPICS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {visible.length === 0 ? (
          messages.length === 0 ? (
            <EmptyState icon={Inbox} title="No messages yet" text="Messages customers send from the Contact page appear here.">
              <a href="/contact" target="_blank" rel="noreferrer" className={adminButton.secondary}>
                <ExternalLink className="h-4 w-4" />
                Open the Contact page
              </a>
            </EmptyState>
          ) : (
            <EmptyState icon={filtering ? SearchX : Inbox} title={emptyTitle} text={emptyText}>
              {(filtering || view !== 'inbox') && (
                <button type="button" onClick={clearParams} className={adminButton.secondary}>
                  Show the inbox
                </button>
              )}
            </EmptyState>
          )
        ) : (
          <>
            <ul className="divide-y divide-line">
              {visible.map((message) => (
                <li key={message.id}>
                  <Link
                    to={`/admin/messages/${message.id}`}
                    className={`flex gap-3 px-4 py-4 hover:bg-page/60 sm:px-5 ${message.read ? '' : 'bg-sand/30'}`}
                  >
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${message.read ? 'bg-transparent' : 'bg-gold'}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-[14px] text-ink ${message.read ? 'font-medium' : 'font-semibold'}`}>
                          {message.name}
                          {!message.read && <span className="sr-only"> (unread)</span>}
                        </span>
                        <span className="shrink-0 text-[12px] text-muted">{formatMessageDate(message.createdAt)}</span>
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                        <span className="font-medium text-ink/80">{getTopicLabel(message.topic)}</span>
                        {message.orderNumber && <span>· {message.orderNumber}</span>}
                        {message.repliedAt && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-olive/10 px-2 py-px text-[11px] font-medium text-olive">
                            <Reply className="h-3 w-3" />
                            Replied
                          </span>
                        )}
                      </span>
                      <span className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted sm:line-clamp-1">{message.message}</span>
                    </span>
                  </Link>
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
    </>
  );
}