import { useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, ExternalLink, Newspaper, Pencil, Plus, Search, SearchX, Star, Trash2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import ImageWithFallback from '../../componentscopy/common/ImageWithFallback';
import Pagination from '../../componentscopy/shop/Pagination';
import { BLOG_CATEGORIES } from '../../data/blogPosts';
import { BRAND } from '../../data/siteConfig';
import { useContent } from '../../hooks/useContent';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { formatPostDate, getBlogCategoryLabel, getPostPath } from '../../utils/blog';
import { POST_STATUS_FILTERS, filterAdminPosts } from '../../utils/blogEditor';

const PAGE_SIZE = 10;
const DEFAULTS = { category: 'all', status: 'all' };
const selectClasses =
  'h-10 rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none';

function StatusBadges({ post }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
          post.draft ? 'bg-line text-muted' : 'bg-olive/10 text-olive'
        }`}
      >
        {post.draft ? 'Draft' : 'Published'}
      </span>
      {post.featured && (
        <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-ink">
          <Star className="h-3 w-3 fill-current text-gold" />
          Featured
        </span>
      )}
    </span>
  );
}

function RowActions({ post, busy, onFeature, onDelete }) {
  const iconButton =
    'inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink disabled:cursor-wait disabled:opacity-50';
  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => onFeature(post)}
        aria-pressed={Boolean(post.featured)}
        aria-label={`Feature ${post.title}`}
        title={post.featured ? 'Featured on the Blog page' : 'Feature on the Blog page'}
        className={iconButton}
      >
        <Star className={`h-4 w-4 ${post.featured ? 'fill-current text-gold' : ''}`} />
      </button>
      <Link to={`/admin/blog/${post.slug}/edit`} aria-label={`Edit ${post.title}`} className={iconButton}>
        <Pencil className="h-4 w-4" />
      </Link>
      <a href={getPostPath(post)} target="_blank" rel="noreferrer" aria-label={`View ${post.title} on the blog`} className={iconButton}>
        <ExternalLink className="h-4 w-4" />
      </a>
      <button type="button" onClick={() => onDelete(post)} aria-label={`Delete ${post.title}`} className={iconButton}>
        <Trash2 className="h-4 w-4" />
      </button>
    </span>
  );
}

/** Route: /admin/blog  (filters in the URL: ?q=sofa&category=care&status=draft&page=2) */
export default function AdminBlog() {
  const { posts, updatePost, deletePost } = useContent();
  const location = useLocation();
  const { searchParams, updateParams, clearParams } = useUrlFilters(DEFAULTS);
  const [deleting, setDeleting] = useState(null); // article waiting for "Delete?" to be confirmed
  const [busySlug, setBusySlug] = useState(null); // article being saved on the server
  // { type: 'success' | 'error', text }
  const [notice, setNotice] = useState(() => (location.state?.flash ? { type: 'success', text: location.state.flash } : null));

  const query = searchParams.get('q') ?? '';
  const categoryParam = searchParams.get('category');
  const category = BLOG_CATEGORIES.some((item) => item.value === categoryParam) ? categoryParam : 'all';
  const statusParam = searchParams.get('status');
  const status = POST_STATUS_FILTERS.some((item) => item.value === statusParam) ? statusParam : 'all';

  const filtered = useMemo(() => filterAdminPosts(posts, { query, category, status }), [posts, query, category, status]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const drafts = posts.filter((post) => post.draft).length;

  /** Runs a server change for one article, then shows what happened (or why it failed). */
  const runForPost = async (post, action, successText, failText) => {
    setBusySlug(post.slug);
    try {
      await action();
      setNotice({ type: 'success', text: successText });
    } catch (error) {
      setNotice({ type: 'error', text: `${failText} ${error.message}` });
    }
    setBusySlug(null);
  };

  const toggleFeatured = (post) => {
    const featured = !post.featured;
    runForPost(
      post,
      () => updatePost(post.slug, { featured }),
      featured
        ? `“${post.title}” is now featured on the Blog page${post.draft ? ' (once it’s published)' : ''}.`
        : `“${post.title}” is no longer featured.`,
      `“${post.title}” couldn’t be changed.`,
    );
  };

  const confirmDelete = () => {
    const post = deleting;
    setDeleting(null);
    runForPost(post, () => deletePost(post.slug), `“${post.title}” was deleted.`, `“${post.title}” couldn’t be deleted.`);
  };

  return (
    <>
      <title>{`Blog | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Blog"
        description={`${posts.length - drafts} published · ${drafts} draft${drafts === 1 ? '' : 's'}`}
        actions={
          <Link to="/admin/blog/new" className={adminButton.primary}>
            <Plus className="h-4 w-4" />
            Write article
          </Link>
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
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => updateParams({ q: event.target.value })}
              placeholder="Search titles"
              aria-label="Search articles"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex">
            <select aria-label="Category" value={category} onChange={(event) => updateParams({ category: event.target.value })} className={selectClasses}>
              <option value="all">All categories</option>
              {BLOG_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select aria-label="Status" value={status} onChange={(event) => updateParams({ status: event.target.value })} className={selectClasses}>
              {POST_STATUS_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visible.length === 0 ? (
          posts.length === 0 ? (
            <EmptyState icon={Newspaper} title="No articles yet" text="Write your first article for the Blog page.">
              <Link to="/admin/blog/new" className={adminButton.primary}>
                <Plus className="h-4 w-4" />
                Write article
              </Link>
            </EmptyState>
          ) : (
            <EmptyState icon={SearchX} title="No matching articles" text="Try another search or filter.">
              <button type="button" onClick={clearParams} className={adminButton.secondary}>
                Clear filters
              </button>
            </EmptyState>
          )
        ) : (
          <>
            {/* Table — tablets and up */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-page/60 text-[12px] uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Article</th>
                    <th scope="col" className="px-3 py-3 font-medium">Category</th>
                    <th scope="col" className="px-3 py-3 font-medium">Status</th>
                    <th scope="col" className="px-3 py-3 font-medium">Date</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((post) => (
                    <tr key={post.slug} className="hover:bg-page/60">
                      <td className="max-w-[420px] px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ImageWithFallback src={post.image} alt="" showLabel={false} className="h-12 w-16 shrink-0 rounded-md border border-line" />
                          <div className="min-w-0">
                            <Link to={`/admin/blog/${post.slug}/edit`} className="block truncate font-semibold text-ink hover:text-olive">
                              {post.title}
                            </Link>
                            <span className="block truncate text-[12px] text-muted">/blog/{post.slug}</span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-ink">{getBlogCategoryLabel(post.category)}</td>
                      <td className="px-3 py-3">
                        <StatusBadges post={post} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-muted">{formatPostDate(post.date)}</td>
                      <td className="px-5 py-3 text-right">
                        <RowActions post={post} busy={busySlug === post.slug} onFeature={toggleFeatured} onDelete={setDeleting} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cards — phones */}
            <ul className="divide-y divide-line md:hidden">
              {visible.map((post) => (
                <li key={post.slug} className="flex gap-3 px-4 py-4">
                  <ImageWithFallback src={post.image} alt="" showLabel={false} className="h-16 w-20 shrink-0 rounded-md border border-line" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/blog/${post.slug}/edit`} className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink">
                      {post.title}
                    </Link>
                    <p className="mt-0.5 text-[12px] text-muted">
                      {getBlogCategoryLabel(post.category)} · {formatPostDate(post.date)}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <StatusBadges post={post} />
                      <RowActions post={post} busy={busySlug === post.slug} onFeature={toggleFeatured} onDelete={setDeleting} />
                    </div>
                  </div>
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

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title}”?`}
        confirmLabel="Delete article"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      >
        It will be removed from the blog straight away, and links to it will stop working.
      </ConfirmDialog>
    </>
  );
}