import { ArrowLeft, ExternalLink, SearchX } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import PostForm from '../../componentscopy/admin/PostForm';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { BRAND } from '../../data/siteConfig';
import { useContent } from '../../hooks/useContent';
import { useShop } from '../../hooks/useShop';
import { getPostBySlug, getPostPath } from '../../utils/blog';
import { postToForm } from '../../utils/blogEditor';
import { todayKey } from '../../utils/cart';

/** Routes: /admin/blog/new and /admin/blog/:slug/edit */
export default function AdminPostEditor() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { posts, addPost, updatePost } = useContent();
  const { products } = useShop();

  const isNew = !slug;
  const post = isNew ? null : getPostBySlug(posts, slug);

  if (!isNew && !post) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Article not found" text="It may have been deleted or moved to a new address.">
          <Link to="/admin/blog" className={adminButton.secondary}>
            Back to articles
          </Link>
        </EmptyState>
      </Panel>
    );
  }

  // Saved on the server; if it fails, PostForm shows the reason and nothing changes.
  const handleSubmit = async (details) => {
    const state = details.draft ? 'saved as a draft' : 'published';
    if (isNew) {
      const saved = await addPost(details);
      navigate('/admin/blog', { state: { flash: `“${saved.title}” was ${state}.` } });
    } else {
      const saved = await updatePost(post.slug, details);
      navigate('/admin/blog', { state: { flash: `“${saved.title}” was saved${saved.draft ? ' as a draft' : ''}.` } });
    }
  };

  return (
    <>
      <title>{`${isNew ? 'Write an article' : `Edit ${post.title}`} | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title={isNew ? 'Write an article' : post.title}
        description={isNew ? 'Save it as a draft until it’s ready to publish.' : `/blog/${post.slug}`}
        actions={
          !isNew && (
            <a href={getPostPath(post)} target="_blank" rel="noreferrer" className={adminButton.secondary}>
              <ExternalLink className="h-4 w-4" />
              {post.draft ? 'Preview draft' : 'View on blog'}
            </a>
          )
        }
      >
        <Link to="/admin/blog" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" />
          All articles
        </Link>
      </AdminPageHeader>

      <PostForm
        key={slug ?? 'new'}
        initialValues={postToForm(post, todayKey())}
        posts={posts}
        products={products}
        editingSlug={post?.slug ?? null}
        submitLabel={isNew ? 'Save article' : 'Save changes'}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/admin/blog')}
      />
    </>
  );
}