/**
 * Turns a list of simple blocks into an email: an HTML version in the store's colours and a plain-text
 * version for mail apps that don't show HTML. Every text is escaped, so customer input is always safe.
 *
 * Blocks:
 *   { eyebrow: 'Order confirmed' }        small gold line above the heading
 *   { heading: 'Thank you, Ayesha!' }
 *   { p: parts }                          paragraph — parts: 'text' | { b: 'bold' } | { a: url, text }
 *   { small: parts }                      smaller grey paragraph
 *   { note: parts }                       highlighted box
 *   { button: 'View your order', url }
 *   { code: 'WELCOME15' }                 large coupon code
 *   { rows: [['Label', 'Value'], …] }     label / value table (a value may have several lines)
 *   { items, totals }                     order lines and totals
 *   { divider: true }
 */
import { BRAND_NAME, DEFAULT_CONTACT, DEFAULT_RETURN_DAYS } from '../data/storeOptions.js';
import Settings from '../models/Settings.js';
import { formatPrice } from '../utils/pricing.js';

// The store's colours (the same as the website).
const COLORS = {
  page: '#F7F4EE',
  sand: '#EAE3D7',
  ink: '#24231F',
  muted: '#77736A',
  olive: '#65734E',
  gold: '#B99562',
  line: '#DED7CB',
  white: '#FFFFFF',
};
const SANS = 'Arial, Helvetica, sans-serif';
const SERIF = "Georgia, 'Times New Roman', serif";

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const toParts = (parts) => (Array.isArray(parts) ? parts : [parts]);

function partsToHtml(parts, linkColor = COLORS.olive) {
  return toParts(parts)
    .map((part) => {
      if (typeof part === 'string') return escapeHtml(part).replace(/\n/g, '<br>');
      if (part.b !== undefined) return `<strong style="color:${COLORS.ink};">${escapeHtml(part.b)}</strong>`;
      if (part.a !== undefined) {
        return `<a href="${escapeHtml(part.a)}" style="color:${linkColor};text-decoration:underline;">${escapeHtml(part.text ?? part.a)}</a>`;
      }
      return '';
    })
    .join('');
}

function partsToText(parts) {
  return toParts(parts)
    .map((part) => {
      if (typeof part === 'string') return part;
      if (part.b !== undefined) return part.b;
      if (part.a !== undefined) return part.text && part.text !== part.a ? `${part.text} (${part.a})` : part.a;
      return '';
    })
    .join('');
}

const cell = (style, content) => `<td style="${style}">${content}</td>`;

function itemsHtml(items, totals) {
  const lines = items
    .map(
      (item) => `<tr>
  ${cell(
    `padding:10px 0;border-bottom:1px solid ${COLORS.line};font-family:${SANS};font-size:14px;line-height:1.45;color:${COLORS.ink};`,
    `${escapeHtml(item.name)}<br><span style="font-size:12.5px;color:${COLORS.muted};">${escapeHtml(item.finishLabel || '')}${
      item.finishLabel ? ' · ' : ''
    }Qty ${item.quantity}</span>`,
  )}
  ${cell(
    `padding:10px 0 10px 12px;border-bottom:1px solid ${COLORS.line};font-family:${SANS};font-size:14px;color:${COLORS.ink};text-align:right;white-space:nowrap;vertical-align:top;`,
    escapeHtml(formatPrice(item.price * item.quantity)),
  )}
</tr>`,
    )
    .join('');
  const totalRows = totals ? totalsList(totals) : [];
  const totalsHtml = totalRows
    .map(([label, value, strong]) => {
      const style = `padding:${strong ? '10px' : '4px'} 0 0;font-family:${SANS};font-size:${strong ? '16px' : '14px'};color:${
        strong ? COLORS.ink : COLORS.muted
      };${strong ? 'font-weight:bold;' : ''}`;
      return `<tr>${cell(style, escapeHtml(label))}${cell(`${style}text-align:right;white-space:nowrap;`, escapeHtml(value))}</tr>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 18px;">${lines}${totalsHtml}</table>`;
}

function totalsList(totals) {
  const rows = [['Subtotal', formatPrice(totals.subtotal)]];
  if (totals.discount > 0) rows.push([`Discount${totals.couponCode ? ` (${totals.couponCode})` : ''}`, `−${formatPrice(totals.discount)}`]);
  rows.push(['Delivery', totals.shipping ? formatPrice(totals.shipping) : 'Free']);
  rows.push(['Total', formatPrice(totals.total), true]);
  return rows;
}

function blockToHtml(block) {
  if (block.eyebrow !== undefined) {
    return `<p style="margin:0 0 6px;font-family:${SANS};font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${COLORS.gold};">${escapeHtml(block.eyebrow)}</p>`;
  }
  if (block.heading !== undefined) {
    return `<h1 style="margin:0 0 16px;font-family:${SERIF};font-size:28px;font-weight:normal;line-height:1.25;color:${COLORS.ink};">${escapeHtml(block.heading)}</h1>`;
  }
  if (block.p !== undefined) {
    return `<p style="margin:0 0 16px;font-family:${SANS};font-size:15px;line-height:1.6;color:${COLORS.ink};">${partsToHtml(block.p)}</p>`;
  }
  if (block.small !== undefined) {
    return `<p style="margin:0 0 14px;font-family:${SANS};font-size:13px;line-height:1.6;color:${COLORS.muted};">${partsToHtml(block.small, COLORS.muted)}</p>`;
  }
  if (block.note !== undefined) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;"><tr>${cell(
      `padding:14px 16px;background:${COLORS.sand};border-radius:6px;font-family:${SANS};font-size:14px;line-height:1.55;color:${COLORS.ink};`,
      partsToHtml(block.note),
    )}</tr></table>`;
  }
  if (block.button !== undefined) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;"><tr><td style="border-radius:6px;background:${COLORS.olive};">
<a href="${escapeHtml(block.url)}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:15px;font-weight:bold;color:${COLORS.white};text-decoration:none;border-radius:6px;">${escapeHtml(block.button)}</a>
</td></tr></table>`;
  }
  if (block.code !== undefined) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr>${cell(
      `padding:16px;border:2px dashed ${COLORS.gold};border-radius:6px;text-align:center;font-family:'Courier New', monospace;font-size:24px;font-weight:bold;letter-spacing:5px;color:${COLORS.gold};`,
      escapeHtml(block.code),
    )}</tr></table>`;
  }
  if (block.rows !== undefined) {
    const rows = block.rows
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(
        ([label, value]) => `<tr>
  ${cell(`padding:7px 14px 7px 0;font-family:${SANS};font-size:13px;color:${COLORS.muted};vertical-align:top;white-space:nowrap;width:1%;`, escapeHtml(label))}
  ${cell(`padding:7px 0;font-family:${SANS};font-size:14px;line-height:1.5;color:${COLORS.ink};`, escapeHtml(value).replace(/\n/g, '<br>'))}
</tr>`,
      )
      .join('');
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">${rows}</table>`;
  }
  if (block.items !== undefined) return itemsHtml(block.items, block.totals);
  if (block.divider) return `<div style="height:1px;background:${COLORS.line};margin:6px 0 20px;line-height:1px;font-size:1px;">&nbsp;</div>`;
  return '';
}

function blockToText(block) {
  if (block.eyebrow !== undefined) return block.eyebrow.toUpperCase();
  if (block.heading !== undefined) return `${block.heading}\n`;
  if (block.p !== undefined || block.small !== undefined) return `${partsToText(block.p ?? block.small)}\n`;
  if (block.note !== undefined) return `> ${partsToText(block.note)}\n`;
  if (block.button !== undefined) return `${block.button}: ${block.url}\n`;
  if (block.code !== undefined) return `Your code: ${block.code}\n`;
  if (block.rows !== undefined) {
    return `${block.rows
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([label, value]) => `${label}: ${String(value).replace(/\n/g, ', ')}`)
      .join('\n')}\n`;
  }
  if (block.items !== undefined) {
    const lines = block.items.map(
      (item) => `- ${item.name}${item.finishLabel ? ` (${item.finishLabel})` : ''} × ${item.quantity} — ${formatPrice(item.price * item.quantity)}`,
    );
    const totals = block.totals ? totalsList(block.totals).map(([label, value]) => `${label}: ${value}`) : [];
    return `${[...lines, '', ...totals].join('\n')}\n`;
  }
  if (block.divider) return '———';
  return '';
}

/** The store's contact details and return window (Admin → Settings, or the defaults). */
export async function getStoreDetails() {
  const settings = await Settings.findById('store').lean();
  return {
    contact: { ...DEFAULT_CONTACT, ...(settings?.contact ?? {}) },
    returnDays: settings?.delivery?.returnDays ?? DEFAULT_RETURN_DAYS,
  };
}

/**
 * Builds the email. `preheader` is the grey preview line mail apps show next to the subject.
 * `footer` is an extra line at the bottom (e.g. why they got it), `unsubscribeUrl` adds an unsubscribe link.
 */
export async function renderEmail({ subject, preheader = '', blocks, footer = '', unsubscribeUrl = '' }) {
  const { contact } = await getStoreDetails();
  const storeLine = [...contact.address, contact.phone, contact.email].filter(Boolean).join(' · ');
  const footerHtml = [
    footer && `<p style="margin:0 0 8px;">${escapeHtml(footer)}</p>`,
    unsubscribeUrl &&
      `<p style="margin:0 0 8px;"><a href="${escapeHtml(unsubscribeUrl)}" style="color:${COLORS.muted};text-decoration:underline;">Unsubscribe</a></p>`,
    `<p style="margin:0;">${escapeHtml(BRAND_NAME)} · ${escapeHtml(storeLine)}</p>`,
  ]
    .filter(Boolean)
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${COLORS.page};">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.page};">
<tr><td align="center" style="padding:32px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td style="padding:0 0 22px;text-align:center;font-family:${SERIF};font-size:26px;letter-spacing:6px;color:${COLORS.ink};">${escapeHtml(BRAND_NAME)}</td></tr>
<tr><td style="background:${COLORS.white};border:1px solid ${COLORS.line};border-radius:8px;padding:32px 28px 16px;">
${blocks.map(blockToHtml).join('\n')}
</td></tr>
<tr><td style="padding:22px 10px;text-align:center;font-family:${SANS};font-size:12px;line-height:1.6;color:${COLORS.muted};">${footerHtml}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    ...blocks.map(blockToText),
    '',
    footer,
    unsubscribeUrl && `Unsubscribe: ${unsubscribeUrl}`,
    `${BRAND_NAME} · ${storeLine}`,
  ]
    .filter((line) => line !== '' && line !== false)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');

  return { subject, html, text };
}