import { ArrowLeft, ArrowRight, ChevronRight, EyeOff, Pencil } from 'lucide-react';
import { Link, useParams } from 'react-router';
import ArticleBody from '../componentscopy/blog/ArticleBody';
import PostCard from '../componentscopy/blog/PostCard';
import Container from '../componentscopy/common/Container';
import ImageWithFallback from '../componentscopy/common/ImageWithFallback';
import SectionHeading from '../componentscopy/home/SectionHeading';
import ProductRail from '../componentscopy/product/ProductRail';
import ShareButtons from '../componentscopy/product/ShareButtons';
import { BRAND } from '../data/siteConfig';
import { useAuth } from '../hooks/useAuth';
import { useContent } from '../hooks/useContent';
import { useShop } from '../hooks/useShop';
import {
  formatPostDate,
  getAdjacentPosts,
  getBlogCategoryLabel,
  getBlogCategoryPath,
  getPostBySlug,
  getPostPath,
  getPostProducts,
  getReadTime,
  getRelatedPosts,
} from '../utils/blog';
import NotFound from './NotFound';

function AdjacentLink({ post, direction }) {
  const older = direction === 'older';
  return (
    <Link
      to={getPostPath(post)}
      className={`group flex flex-col gap-1 rounded-lg border border-line bg-card p-5 hover:border-ink ${
        older ? 'sm:items-end sm:text-right' : ''
      }`}
    >
      <span className="flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.12em] text-gold">
        {!older && <ArrowLeft className="h-3.5 w-3.5" />}
        {older ? 'Older article' : 'Newer article'}
        {older && <ArrowRight className="h-3.5 w-3.5" />}
      </span>
      <span className="font-serif text-[19px] leading-snug text-ink group-hover:text-olive">{post.title}</span>
    </Link>
  );
}

/** Shown to admins only: draft notice and a shortcut to the editor. */
function AdminBar({ post }) {
  return (
    <div className={post.draft ? 'bg-gold/15' : 'bg-sand'}>
      <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 text-[13px] text-ink">
        <p className="flex items-center gap-2">
          {post.draft && <EyeOff className="h-4 w-4 shrink-0 text-gold" />}
          {post.draft ? (
            <span>
              <span className="font-semibold">Draft</span> — only admins can see this article.
            </span>
          ) : (
            'You’re signed in as an admin.'
          )}
        </p>
        <Link to={`/admin/blog/${post.slug}/edit`} className="inline-flex items-center gap-1.5 font-semibold hover:text-olive">
          <Pencil className="h-3.5 w-3.5" />
          Edit article
        </Link>
      </Container>
    </div>
  );
}

/** Route: /blog/:slug */
export default function BlogPost() {
  const { slug } = useParams();
  const { products } = useShop();
  const { posts, publishedPosts } = useContent();
  const { isAdmin } = useAuth();
  const post = getPostBySlug(posts, slug);

  if (!post || (post.draft && !isAdmin)) {
    return <NotFound title="Article not found" message="This article may have moved. Have a look at our latest articles instead." />;
  }

  const categoryLabel = getBlogCategoryLabel(post.category);
  const { newer, older } = getAdjacentPosts(publishedPosts, post);
  const lookProducts = getPostProducts(post, products);
  const related = getRelatedPosts(publishedPosts, post);

  return (
    <>
      <title>{`${post.title} | ${BRAND.name}`}</title>
      <meta name="description" content={post.excerpt} />
      {post.draft && <meta name="robots" content="noindex" />}

      {isAdmin && <AdminBar post={post} />}

      <article>
        <header className="border-b border-line bg-sand/50">
          <Container>
            <nav aria-label="Breadcrumb" className="py-4 lg:py-5">
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
                <li>
                  <Link to="/" className="hover:text-ink">
                    Home
                  </Link>
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRight className="h-3 w-3 text-muted/60" aria-hidden="true" />
                  <Link to="/blog" className="hover:text-ink">
                    Blog
                  </Link>
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRight className="h-3 w-3 text-muted/60" aria-hidden="true" />
                  <Link to={getBlogCategoryPath(post.category)} className="hover:text-ink">
                    {categoryLabel}
                  </Link>
                </li>
              </ol>
            </nav>

            <div className="mx-auto max-w-3xl pb-12 pt-4 text-center lg:pb-16 lg:pt-6">
              <Link
                to={getBlogCategoryPath(post.category)}
                className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold hover:text-olive"
              >
                {categoryLabel}
              </Link>
              <h1 className="mt-3 font-serif text-[36px] leading-[1.1] text-ink sm:text-[50px]">{post.title}</h1>
              <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-relaxed text-muted sm:text-[17px]">{post.excerpt}</p>
              <p className="mt-6 text-[13px] text-muted">
                <span className="font-medium text-ink">{post.author}</span> · {formatPostDate(post.date)} ·{' '}
                {getReadTime(post)} min read
              </p>
            </div>
          </Container>
        </header>

        <Container className="pt-10 lg:pt-14">
          <ImageWithFallback
            src={post.image}
            alt=""
            loading="eager"
            className="mx-auto aspect-[4/3] w-full max-w-5xl rounded-lg sm:aspect-[2/1]"
          />
        </Container>

        <Container>
          <div className="mx-auto max-w-[720px] py-10 lg:py-14">
            <ArticleBody blocks={post.content} />

            <footer className="mt-12 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <ShareButtons title={post.title} />
              <Link to="/blog" className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink hover:text-olive">
                <ArrowLeft className="h-4 w-4" />
                Back to Blog
              </Link>
            </footer>
          </div>
        </Container>
      </article>

      <Container>
        {lookProducts.length > 0 && (
          <div className="-mt-6 lg:-mt-10">
            <ProductRail title="Shop the Look" products={lookProducts} viewAllTo="/shop" />
          </div>
        )}

        {(newer || older) && (
          <nav aria-label="More articles" className="mt-14 grid gap-4 sm:grid-cols-2">
            {newer ? <AdjacentLink post={newer} direction="newer" /> : <span className="hidden sm:block" />}
            {older && <AdjacentLink post={older} direction="older" />}
          </nav>
        )}
      </Container>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="py-16 lg:py-24">
          <Container>
            <SectionHeading
              id="related-title"
              eyebrow="Keep Reading"
              title="More from the blog"
              aside={
                <Link to="/blog" className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink hover:text-olive">
                  View all articles
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
              {related.map((item) => (
                <PostCard key={item.slug} post={item} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}