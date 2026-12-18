import { BRAND, CONTACT_TOPICS } from '../data/siteConfig';

export const getTopic = (value) => CONTACT_TOPICS.find((topic) => topic.value === value) ?? null;

export const getTopicLabel = (value) => getTopic(value)?.label ?? 'General question';

export const MESSAGE_VIEWS = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'unread', label: 'Unread' },
  { value: 'archived', label: 'Archived' },
];

const inView = (message, view) => {
  if (view === 'archived') return message.archived;
  if (view === 'unread') return !message.archived && !message.read;
  return !message.archived;
};

export const countInView = (messages, view) => messages.filter((message) => inView(message, view)).length;

export function filterMessages(messages, { view = 'inbox', topic = 'all', query = '' }) {
  const text = query.trim().toLowerCase();
  return messages.filter(
    (message) =>
      inView(message, view) &&
      (topic === 'all' || message.topic === topic) &&
      (!text ||
        [message.name, message.email, message.orderNumber, message.message].some((value) =>
          value.toLowerCase().includes(text),
        )),
  );
}

export const countUnread = (messages) => countInView(messages, 'unread');

const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const fullFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function formatMessageDate(iso, now = new Date()) {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return timeFormat.format(date);
  return date.getFullYear() === now.getFullYear() ? dayFormat.format(date) : fullFormat.format(date);
}

export function getReplyLink(message) {
  const subject = `Re: ${getTopicLabel(message.topic)}${message.orderNumber ? ` (${message.orderNumber})` : ''} — ${BRAND.name}`;
  const firstName = message.name.split(' ')[0];
  const quoted = message.message
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
  const body = `Hi ${firstName},\n\n\n\nBest regards,\n${BRAND.name} Customer Care\n\n${message.name} wrote:\n${quoted}`;
  return `mailto:${message.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}