import { useRef, useState } from 'react';
import { CircleAlert, Heading2, Lightbulb, List, ListOrdered, Quote, Search, X } from 'lucide-react';
import { BLOG_CATEGORIES } from '../../data/blogPosts';
import { MAX_LOOK_PRODUCTS, formToPost, imageForSlug, textToBlocks, validatePostForm } from '../../utils/blogEditor';
import { getReadTime, getWordCount } from '../../utils/blog';
import { formatPrice } from '../../utils/format';
import { slugify } from '../../utils/product';
import ArticleBody from '../blog/ArticleBody';
import { FieldError, SelectField, TextField } from '../checkout/FormFields';
import ImageWithFallback from '../common/ImageWithFallback';
import { Panel } from './AdminUI';
import { adminButton } from './adminStyles';
import Switch from './Switch';

const MAX_EXCERPT = 240;

// Toolbar: each button adds a block at the cursor (or turns the selected text into one).
const TOOLS = [
  { id: 'heading', label: 'Heading', icon: Heading2, prefix: () => '## ', sample: 'Section heading' },
  { id: 'list', label: 'Bulleted list', icon: List, prefix: () => '- ', sample: 'List item', perLine: true },
  { id: 'ordered', label: 'Numbered list', icon: ListOrdered, prefix: (index) => `${index + 1}. `, sample: 'First step', perLine: true },
  { id: 'quote', label: 'Quote', icon: Quote, prefix: () => '> ', sample: 'A line worth quoting' },
  { id: 'tip', label: 'Tip', icon: Lightbulb, prefix: () => 'Tip: ', sample: 'A helpful tip' },
];

const FORMAT_HELP = [
  ['## Heading', 'Section heading'],
  ['- Item', 'Bulleted list (one item per line)'],
  ['1. Item', 'Numbered list'],
  ['> Text', 'Large pull quote'],
  ['Tip: Text', 'Highlighted tip box'],
  ['Blank line', 'Starts a new paragraph'],
];

// Where to move focus for the first error, in the order fields appear.
const FOCUS_TARGETS = ['title', 'slug', 'excerpt', 'body', 'date', 'author', 'image'];

const textareaClasses = (hasError) =>
  `w-full resize-y rounded-md border bg-card px-3 py-2.5 text-[13.5px] leading-relaxed text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/20 ${
    hasError ? 'border-gold' : 'border-line focus:border-gold'
  }`;

/** "Shop the Look": pick up to MAX_LOOK_PRODUCTS products shown under the article. */
function ProductPicker({ products, selected, onChange }) {
  const [query, setQuery] = useState('');
  const chosen = selected.map((id) => products.find((product) => product.id === id)).filter(Boolean);
  const text = query.trim().toLowerCase();
  const matches = products.filter((product) => !text || product.name.toLowerCase().includes(text));
  const full = chosen.length >= MAX_LOOK_PRODUCTS;

  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  return (
    <div>
      {chosen.length > 0 ? (
        <ul className="mb-3 flex flex-wrap gap-2" aria-label="Chosen products">
          {chosen.map((product) => (
            <li key={product.id} className="flex items-center gap-1 rounded-full bg-sand py-1 pl-3 pr-1 text-[12.5px] text-ink">
              {product.name}
              <button
                type="button"
                onClick={() => toggle(product.id)}
                aria-label={`Remove ${product.name}`}
                className="flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-card hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-[12.5px] text-muted">No products chosen — the section is hidden.</p>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search products"
          aria-label="Search products to add"
          className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
        />
      </div>
      <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto rounded-md border border-line">
        {matches.map((product) => {
          const checked = selected.includes(product.id);
          return (
            <li key={product.id}>
              <label
                className={`flex items-center gap-3 px-3 py-2 text-[13px] ${
                  !checked && full ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-page'
                }`}
              >
                <input
                  id={`post-product-${product.id}`}
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && full}
                  onChange={() => toggle(product.id)}
                  className="h-4 w-4 shrink-0 accent-[var(--accent-olive)]"
                />
                <ImageWithFallback src={product.image} alt="" showLabel={false} className="h-8 w-10 shrink-0 rounded border border-line" />
                <span className="min-w-0 flex-1 truncate text-ink">{product.name}</span>
                <span className="text-muted">{formatPrice(product.price)}</span>
              </label>
            </li>
          );
        })}
        {matches.length === 0 && <li className="px-3 py-4 text-center text-[12.5px] text-muted">No products match.</li>}
      </ul>
      <p className="mt-2 text-[12px] text-muted">
        {chosen.length}/{MAX_LOOK_PRODUCTS} chosen · shown in the order you pick them.
      </p>
    </div>
  );
}

/**
 * Write / edit an article. Calls onSubmit with the article fields when everything is valid.
 * onSubmit saves on the server; if it throws, the server's message is shown on the form.
 */
export default function PostForm({ initialValues, posts, products, editingSlug = null, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('write');
  const bodyRef = useRef(null);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  // While the address hasn't been edited by hand, it follows the title (and the image path follows it).
  const updateTitle = (title) => {
    setForm((prev) => {
      if (!prev.autoSlug) return { ...prev, title };
      const slug = slugify(title);
      const image = prev.image === imageForSlug(prev.slug) ? imageForSlug(slug) : prev.image;
      return { ...prev, title, slug, image };
    });
    setErrors((prev) => ({ ...prev, title: undefined, slug: undefined }));
  };

  const updateSlug = (value) => {
    const slug = value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-');
    setForm((prev) => {
      // New articles: the image path keeps following the address. Existing ones keep their photo.
      const followImage = !editingSlug && prev.image === imageForSlug(prev.slug);
      return { ...prev, slug, autoSlug: false, image: followImage ? imageForSlug(slug) : prev.image };
    });
    if (errors.slug) setErrors((prev) => ({ ...prev, slug: undefined }));
  };

  const insertBlock = (tool) => {
    const textarea = bodyRef.current;
    const { selectionStart, selectionEnd, value } = textarea;
    const selected = value.slice(selectionStart, selectionEnd).trim();
    const lines = (selected || tool.sample).split('\n').map((line) => line.trim()).filter(Boolean);
    const block = tool.perLine
      ? lines.map((line, index) => `${tool.prefix(index)}${line}`).join('\n')
      : `${tool.prefix(0)}${lines.join(' ')}`;

    const before = value.slice(0, selectionStart).replace(/\s+$/, '');
    const after = value.slice(selectionEnd).replace(/^\s+/, '');
    const head = before ? `${before}\n\n` : '';
    update('body', `${head}${block}${after ? `\n\n${after}` : ''}`);

    // Select the sample text so it can be typed over (or put the cursor after the new block).
    const start = head.length + (selected ? block.length : tool.prefix(0).length);
    const end = selected ? start : start + tool.sample.length;
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start, end);
    });
  };

  const showErrors = (nextErrors) => {
    setErrors(nextErrors);
    const firstError = FOCUS_TARGETS.find((field) => nextErrors[field]);
    if (!firstError) return false;
    if (firstError === 'body') setTab('write');
    requestAnimationFrame(() => document.getElementById(`post-${firstError}`)?.focus());
    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaveError('');
    if (showErrors(validatePostForm(form, posts, editingSlug))) return;

    const knownProducts = form.products.filter((id) => products.some((product) => product.id === id));
    setSaving(true);
    try {
      await onSubmit(formToPost({ ...form, products: knownProducts })); // the page moves on when it's saved
    } catch (error) {
      // The server checks every field again; its messages use the same field names as this form.
      if (!showErrors(error.fields ?? {})) setSaveError(error.message);
      setSaving(false);
    }
  };

  const blocks = textToBlocks(form.body);
  const words = getWordCount({ content: blocks });
  const hasErrors = Object.values(errors).some(Boolean);
  const otherFeatured = posts.find((post) => post.featured && post.slug !== editingSlug);
  const slugChanged = editingSlug && form.slug !== editingSlug;

  return (
    <form id="post-form" onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      {hasErrors && (
        <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink xl:col-span-2">
          <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          Please fix the highlighted fields.
        </p>
      )}

      <div className="min-w-0 space-y-6">
        <Panel title="Article">
          <div className="space-y-4">
            <TextField
              idPrefix="post"
              name="title"
              label="Title"
              value={form.title}
              error={errors.title}
              onChange={(event) => updateTitle(event.target.value)}
              placeholder="e.g. How to Choose a Dining Table"
            />
            <div>
              <TextField
                idPrefix="post"
                name="slug"
                label="Web address"
                value={form.slug}
                error={errors.slug}
                onChange={(event) => updateSlug(event.target.value)}
                placeholder="how-to-choose-a-dining-table"
                autoComplete="off"
              />
              <p className="mt-1.5 break-all text-[12px] text-muted">
                /blog/{form.slug || '…'}
                {slugChanged && ` — links to /blog/${editingSlug} will stop working.`}
              </p>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label htmlFor="post-excerpt" className="text-[12.5px] font-medium text-ink">
                  Summary
                </label>
                <span className="text-[11.5px] text-muted" aria-hidden="true">
                  {form.excerpt.length}/{MAX_EXCERPT}
                </span>
              </div>
              <textarea
                id="post-excerpt"
                rows={3}
                maxLength={MAX_EXCERPT}
                value={form.excerpt}
                onChange={(event) => update('excerpt', event.target.value)}
                aria-invalid={Boolean(errors.excerpt)}
                aria-describedby={errors.excerpt ? 'post-excerpt-error' : 'post-excerpt-hint'}
                placeholder="One or two sentences shown on the article card and under the title."
                className={textareaClasses(errors.excerpt)}
              />
              <FieldError id="post-excerpt-error" message={errors.excerpt} />
              {!errors.excerpt && (
                <p id="post-excerpt-hint" className="mt-1.5 text-[12px] text-muted">
                  Shown on the article cards and under the title.
                </p>
              )}
            </div>
          </div>
        </Panel>

        <Panel
          title="Content"
          description={
            words ? `${words} word${words === 1 ? '' : 's'} · about ${getReadTime({ content: blocks })} min read` : 'Nothing written yet'
          }
          action={
            <div className="flex rounded-md border border-line bg-page p-0.5" role="group" aria-label="Editor view">
              {[
                ['write', 'Write'],
                ['preview', 'Preview'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tab === value}
                  onClick={() => setTab(value)}
                  className={`h-8 rounded px-3 text-[12.5px] font-medium ${
                    tab === value ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          }
        >
          {tab === 'write' ? (
            <>
              <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Formatting">
                {TOOLS.map(({ id, label, icon: Icon, ...tool }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => insertBlock({ id, ...tool })}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-[12px] font-medium text-ink hover:border-ink"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <textarea
                ref={bodyRef}
                id="post-body"
                rows={18}
                value={form.body}
                onChange={(event) => update('body', event.target.value)}
                aria-invalid={Boolean(errors.body)}
                aria-describedby={errors.body ? 'post-body-error' : undefined}
                placeholder={'Start with an introduction…\n\n## A section heading\n\nA paragraph of text.\n\n- A list item\n- Another item'}
                className={textareaClasses(errors.body)}
              />
              <FieldError id="post-body-error" message={errors.body} />
              <details className="mt-3 rounded-md bg-page px-4 py-3 text-[12.5px] text-ink">
                <summary className="cursor-pointer font-medium">Formatting help</summary>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                  {FORMAT_HELP.map(([syntax, meaning]) => (
                    <div key={syntax} className="contents">
                      <dt className="font-mono text-[12px] text-ink">{syntax}</dt>
                      <dd className="text-muted">{meaning}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </>
          ) : (
            <div className="min-h-64 rounded-md border border-line px-4 py-5 sm:px-6">
              {blocks.length ? (
                <ArticleBody blocks={blocks} />
              ) : (
                <p className="text-[13px] text-muted">Nothing to preview yet — write something first.</p>
              )}
            </div>
          )}
        </Panel>
      </div>

      <div className="min-w-0 space-y-6">
        <Panel title="Publishing">
          <div className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-[12.5px] font-medium text-ink">Status</legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['published', 'Published', 'Everyone can read it'],
                  ['draft', 'Draft', 'Only admins can see it'],
                ].map(([value, label, hint]) => (
                  <label
                    key={value}
                    className="flex cursor-pointer flex-col rounded-md border border-line p-3 hover:border-ink has-checked:border-ink has-checked:bg-sand/50 has-focus-visible:ring-2 has-focus-visible:ring-gold/30"
                  >
                    <input
                      type="radio"
                      name="post-status"
                      value={value}
                      checked={form.status === value}
                      onChange={() => update('status', value)}
                      className="sr-only"
                    />
                    <span className="text-[13.5px] font-semibold text-ink">{label}</span>
                    <span className="text-[11.5px] text-muted">{hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex items-start justify-between gap-4">
              <div>
                <p id="post-featured-label" className="text-[14px] font-medium text-ink">
                  Feature on the Blog page
                </p>
                <p className="text-[12.5px] text-muted">
                  {form.featured && otherFeatured
                    ? `Replaces “${otherFeatured.title}”.`
                    : 'Shown large at the top. Only one article can be featured.'}
                </p>
              </div>
              <Switch id="post-featured" checked={form.featured} labelledBy="post-featured-label" onChange={(value) => update('featured', value)} />
            </div>

            <TextField
              idPrefix="post"
              name="date"
              label="Date"
              type="date"
              value={form.date}
              error={errors.date}
              onChange={(event) => update('date', event.target.value)}
            />
            <SelectField
              idPrefix="post"
              name="category"
              label="Category"
              options={BLOG_CATEGORIES}
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
            />
            <TextField
              idPrefix="post"
              name="author"
              label="Author"
              value={form.author}
              error={errors.author}
              onChange={(event) => update('author', event.target.value)}
            />
          </div>
        </Panel>

        <Panel title="Cover image">
          <TextField
            idPrefix="post"
            name="image"
            label="Image path"
            value={form.image}
            error={errors.image}
            onChange={(event) => update('image', event.target.value)}
            placeholder="/images/blog/my-article.jpg"
          />
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Put the photo in <span className="font-medium text-ink">public/images/blog/</span> (landscape, about 1600 × 900).
          </p>
          <ImageWithFallback src={form.image.trim()} alt="Cover preview" className="mt-3 aspect-[16/9] w-full rounded-md border border-line" />
        </Panel>

        <Panel title="Shop the Look" description="Products shown under the article">
          <ProductPicker products={products} selected={form.products} onChange={(value) => update('products', value)} />
        </Panel>

        {saveError && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            {saveError}
          </p>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className={`${adminButton.primary} flex-1`}>
            {saving ? 'Saving…' : submitLabel}
          </button>
          <button type="button" onClick={onCancel} className={adminButton.secondary}>
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}