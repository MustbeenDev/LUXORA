/**
 * Helpers for Admin → Blog: the article form and the simple text format used to write articles.
 *
 * Writing format (one block per paragraph, blank line between blocks):
 *   ## Heading
 *   - bullet item          (one per line)
 *   1. numbered item       (one per line)
 *   > Pull quote
 *   Tip: highlighted tip
 *   Anything else is a normal paragraph.
 */
import { BLOG_CATEGORIES } from '../data/blogPosts';
import { BRAND } from '../data/siteConfig';

export const DEFAULT_AUTHOR = `${BRAND.copyrightName} Design Studio`;
export const MAX_LOOK_PRODUCTS = 8;

/* ------------------------------ Text ↔ blocks ------------------------------ */

/** Article blocks → text for the editor. */
export const blocksToText = (blocks) =>
  blocks
    .map((block) => {
      if (typeof block === 'string') return block;
      if (block.heading) return `## ${block.heading}`;
      if (block.list) return block.list.map((item, index) => (block.ordered ? `${index + 1}. ${item}` : `- ${item}`)).join('\n');
      if (block.quote) return `> ${block.quote}`;
      if (block.tip) return `Tip: ${block.tip}`;
      return '';
    })
    .filter(Boolean)
    .join('\n\n');

const HEADING = /^#{1,3}\s+(.*)$/;
const BULLET = /^[-*•]\s+(.*)$/;
const NUMBERED = /^\d+[.)]\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;
const TIP = /^tip:\s*(.*)$/i;

/** Editor text → article blocks (the format src/data/blogPosts.js uses). */
export function textToBlocks(text = '') {
  const blocks = [];
  let current = null; // { kind: 'text' | 'quote' | 'tip', lines } or { kind: 'list' | 'ordered', items }

  const joinLines = (lines) => lines.join(' ').replace(/\s+/g, ' ').trim();
  const flush = () => {
    if (!current) return;
    if (current.kind === 'list' || current.kind === 'ordered') {
      const items = current.items.map((item) => item.trim()).filter(Boolean);
      if (items.length) blocks.push(current.kind === 'ordered' ? { list: items, ordered: true } : { list: items });
    } else {
      const value = joinLines(current.lines);
      if (value) blocks.push(current.kind === 'text' ? value : { [current.kind]: value });
    }
    current = null;
  };
  const start = (kind) => {
    flush();
    current = kind === 'list' || kind === 'ordered' ? { kind, items: [] } : { kind, lines: [] };
  };

  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .forEach((rawLine) => {
      const line = rawLine.trim();
      let match;
      if (!line) {
        flush();
      } else if ((match = HEADING.exec(line))) {
        flush();
        if (match[1].trim()) blocks.push({ heading: match[1].trim() });
      } else if ((match = BULLET.exec(line)) || (match = NUMBERED.exec(line))) {
        const kind = BULLET.test(line) ? 'list' : 'ordered';
        if (current?.kind !== kind) start(kind);
        current.items.push(match[1]);
      } else if ((match = QUOTE.exec(line))) {
        if (current?.kind !== 'quote') start('quote');
        current.lines.push(match[1]);
      } else if ((match = TIP.exec(line))) {
        start('tip');
        current.lines.push(match[1]);
      } else if (current?.kind === 'list' || current?.kind === 'ordered') {
        current.items[current.items.length - 1] += ` ${line}`; // wrapped list item
      } else {
        if (!current) start('text');
        current.lines.push(line);
      }
    });
  flush();
  return blocks;
}

/* ---------------------------------- List ---------------------------------- */

export const POST_STATUS_FILTERS = [
  { value: 'all', label: 'All articles' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'featured', label: 'Featured' },
];

export function filterAdminPosts(posts, { query = '', category = 'all', status = 'all' }) {
  const text = query.trim().toLowerCase();
  return posts.filter(
    (post) =>
      (!text || post.title.toLowerCase().includes(text) || post.slug.includes(text)) &&
      (category === 'all' || post.category === category) &&
      (status === 'all' ||
        (status === 'published' && !post.draft) ||
        (status === 'draft' && post.draft) ||
        (status === 'featured' && post.featured)),
  );
}

/* ---------------------------------- Form ---------------------------------- */

export const imageForSlug = (slug) => `/images/blog/${slug || 'new-article'}.jpg`;

export function postToForm(post, today) {
  if (!post) {
    return {
      title: '',
      slug: '',
      excerpt: '',
      category: BLOG_CATEGORIES[0].value,
      author: DEFAULT_AUTHOR,
      date: today,
      image: imageForSlug(''),
      status: 'draft',
      featured: false,
      products: [],
      body: '',
      autoSlug: true, // slug and image follow the title until edited by hand
    };
  }
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    category: post.category,
    author: post.author,
    date: post.date,
    image: post.image,
    status: post.draft ? 'draft' : 'published',
    featured: Boolean(post.featured),
    products: [...(post.products ?? [])],
    body: blocksToText(post.content),
    autoSlug: false,
  };
}

/** Returns { field: message } for every problem in the form. */
export function validatePostForm(form, posts, editingSlug = null) {
  const errors = {};
  const excerpt = form.excerpt.trim();

  if (form.title.trim().length < 5) errors.title = 'Please enter a title (at least 5 characters).';
  if (!form.slug) errors.slug = 'Please enter a web address.';
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) errors.slug = 'Use lowercase letters, numbers and dashes only.';
  else if (posts.some((post) => post.slug === form.slug && post.slug !== editingSlug)) {
    errors.slug = 'Another article already uses this address.';
  }
  if (excerpt.length < 20) errors.excerpt = 'Write a short summary (at least 20 characters).';
  else if (excerpt.length > 240) errors.excerpt = 'Keep the summary under 240 characters.';
  if (!form.author.trim()) errors.author = 'Please enter the author.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) errors.date = 'Choose a date.';
  if (!/^(\/|https?:\/\/)\S+\.(jpe?g|png|webp|avif)$/i.test(form.image.trim())) {
    errors.image = 'Enter an image path like /images/blog/my-article.jpg.';
  }
  if (form.body.trim().length < 50 || !textToBlocks(form.body).length) {
    errors.body = 'Write the article (at least 50 characters).';
  }
  return errors;
}

/** Turns form values into the saved article. */
export const formToPost = (form) => ({
  slug: form.slug,
  title: form.title.trim(),
  excerpt: form.excerpt.trim(),
  category: form.category,
  author: form.author.trim(),
  date: form.date,
  image: form.image.trim(),
  featured: form.featured,
  draft: form.status === 'draft',
  products: form.products,
  content: textToBlocks(form.body),
});