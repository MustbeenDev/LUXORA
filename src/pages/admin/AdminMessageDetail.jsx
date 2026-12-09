import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CircleAlert,
  Inbox,
  Mail,
  MailOpen,
  Phone,
  Reply,
  SearchX,
  Trash2,
  Undo2,
  UserRound,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { AdminPageHeader, EmptyState, OrderStatusBadge, Panel } from '../../componentscopy/admin/AdminUI';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { BRAND } from '../../data/siteConfig';
import { useContent } from '../../hooks/useContent';
import { useShop } from '../../hooks/useShop';
import { getCustomers } from '../../services/authService';
import { getCustomerPath } from '../../utils/adminCustomers';
import { formatPrice } from '../../utils/format';
import { formatMessageDate, getReplyLink, getTopicLabel } from '../../utils/messages';
import { formatOrderDate, formatOrderDateTime } from '../../utils/orders';

/** Route: /admin/messages/:messageId */
export default function AdminMessageDetail() {
  const { messageId } = useParams();
  const navigate = useNavigate();
  const { messages, updateMessage, deleteMessage } = useContent();
  const { orders } = useShop();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false); // a change is being saved on the server
  const [actionError, setActionError] = useState(null); // { messageId, text }
  const message = messages.find((item) => item.id === messageId) ?? null;

  // Opening a message marks it as read — once, so "Mark as unread" isn't undone straight away.
  const markedId = useRef(null);
  useEffect(() => {
    if (!message || message.read || markedId.current === message.id) return;
    markedId.current = message.id;
    updateMessage(message.id, { read: true }).catch(() => {}); // not critical: it stays unread if this fails
  }, [message, updateMessage]);

  if (!message) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Message not found" text="It may have been deleted.">
          <Link to="/admin/messages" className={adminButton.secondary}>
            Back to messages
          </Link>
        </EmptyState>
      </Panel>
    );
  }

  const order = message.orderNumber ? orders.find((item) => item.id === message.orderNumber) ?? null : null;
  const email = message.email.toLowerCase();
  const isCustomer =
    orders.some((item) => item.contact.email.toLowerCase() === email) ||
    getCustomers().some((user) => user.email.toLowerCase() === email);
  const otherMessages = messages.filter((item) => item.email === message.email && item.id !== message.id);

  /** Saves a change on the server, then goes back to the list with `flash` (or stays and shows why it failed). */
  const run = async (action, flash) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      if (flash) navigate('/admin/messages', { state: { flash } });
    } catch (error) {
      setActionError({ messageId: message.id, text: `Not saved: ${error.message}` });
    }
    setBusy(false);
  };

  const toggleArchived = () =>
    run(() => updateMessage(message.id, { archived: !message.archived }), message.archived ? 'Message moved to the inbox.' : 'Message archived.');

  const markUnread = () => run(() => updateMessage(message.id, { read: false }), 'Message marked as unread.');

  const handleDelete = () => {
    setConfirmDelete(false);
    run(() => deleteMessage(message.id), 'Message deleted.');
  };

  const setReplied = (replied) => run(() => updateMessage(message.id, { replied }));

  return (
    <>
      <title>{`Message from ${message.name} | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title={message.name}
        description={`${getTopicLabel(message.topic)} · ${formatOrderDateTime(message.createdAt)}`}
        actions={
          <>
            <a href={getReplyLink(message)} className={adminButton.primary}>
              <Reply className="h-4 w-4" />
              Reply by email
            </a>
            <button type="button" onClick={toggleArchived} disabled={busy} className={adminButton.secondary}>
              {message.archived ? <Inbox className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
              {message.archived ? 'Move to inbox' : 'Archive'}
            </button>
            <button type="button" onClick={() => setConfirmDelete(true)} disabled={busy} className={adminButton.secondary} aria-label="Delete message">
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        }
      >
        <Link to="/admin/messages" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" />
          All messages
        </Link>
        {message.archived && (
          <span className="mb-2 inline-flex rounded-full bg-line px-2.5 py-0.5 text-[11.5px] font-medium text-muted">Archived</span>
        )}
      </AdminPageHeader>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {actionError?.messageId === message.id && (
            <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
              <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
              {actionError.text}
            </p>
          )}
          <Panel title="Message">
            <p className="whitespace-pre-line break-words text-[14.5px] leading-relaxed text-ink">{message.message}</p>
            <div className="mt-6 flex flex-col gap-3 border-t border-line pt-4 text-[13px] sm:flex-row sm:items-center sm:justify-between">
              {message.repliedAt ? (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-olive">
                  <Reply className="h-4 w-4" />
                  Replied on {formatOrderDate(message.repliedAt)}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setReplied(false)}
                    className="inline-flex items-center gap-1 font-medium text-muted underline underline-offset-4 hover:text-ink"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    Undo
                  </button>
                </p>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setReplied(true)}
                  className="inline-flex items-center gap-1.5 self-start font-medium text-ink underline underline-offset-4 hover:text-olive"
                >
                  <Reply className="h-4 w-4" />
                  Mark as replied
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={markUnread}
                className="inline-flex items-center gap-1.5 self-start font-medium text-muted underline underline-offset-4 hover:text-ink"
              >
                <MailOpen className="h-4 w-4" />
                Mark as unread
              </button>
            </div>
          </Panel>

          {otherMessages.length > 0 && (
            <Panel title={`Other messages from ${message.name.split(' ')[0]}`} bodyClassName="">
              <ul className="divide-y divide-line">
                {otherMessages.map((item) => (
                  <li key={item.id}>
                    <Link to={`/admin/messages/${item.id}`} className="block px-5 py-3.5 hover:bg-page">
                      <span className="flex items-baseline justify-between gap-3 text-[13px]">
                        <span className="font-medium text-ink">{getTopicLabel(item.topic)}</span>
                        <span className="shrink-0 text-[12px] text-muted">{formatMessageDate(item.createdAt)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-muted">{item.message}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="From">
            <ul className="space-y-2.5 text-[13.5px]">
              <li className="flex items-center gap-2.5">
                <UserRound className="h-4 w-4 shrink-0 text-muted" />
                {isCustomer ? (
                  <Link to={getCustomerPath(message.email)} className="font-medium text-ink hover:text-olive">
                    {message.name}
                  </Link>
                ) : (
                  <span className="font-medium text-ink">{message.name}</span>
                )}
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-muted" />
                <a href={`mailto:${message.email}`} className="min-w-0 truncate text-ink hover:text-olive">
                  {message.email}
                </a>
              </li>
              {message.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-muted" />
                  <a href={`tel:${message.phone.replace(/[^\d+]/g, '')}`} className="text-ink hover:text-olive">
                    {message.phone}
                  </a>
                </li>
              )}
            </ul>
            <p className="mt-3 text-[12.5px] text-muted">
              {isCustomer ? (
                <Link to={getCustomerPath(message.email)} className="font-medium text-ink underline underline-offset-2 hover:text-olive">
                  View customer
                </Link>
              ) : (
                'No account or orders with this email.'
              )}
            </p>
          </Panel>

          {message.orderNumber && (
            <Panel title="Order">
              {order ? (
                <Link to={`/admin/orders/${order.id}`} className="block rounded-md border border-line p-3.5 hover:border-ink">
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-[14px] font-semibold text-ink">#{order.id}</span>
                    <OrderStatusBadge order={order} size="sm" />
                  </span>
                  <span className="mt-1 block text-[12.5px] text-muted">
                    {formatOrderDate(order.createdAt)} · {formatPrice(order.totals.total)}
                    {order.contact.email.toLowerCase() !== email && ' · placed with a different email'}
                  </span>
                </Link>
              ) : (
                <p className="text-[13px] leading-relaxed text-muted">
                  No order with the number <span className="font-semibold text-ink">{message.orderNumber}</span>. Check the
                  number with the customer.
                </p>
              )}
            </Panel>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this message?"
        confirmLabel="Delete message"
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      >
        The message from {message.name} will be removed for good.
      </ConfirmDialog>
    </>
  );
}