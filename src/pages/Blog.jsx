import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import FeaturedPost from '../componentscopy/blog/FeaturedPost';
import PostCard from '../componentscopy/blog/PostCard';
import Container from '../componentscopy/common/Container';
import NewsletterBand from '../componentscopy/home/NewsletterBand';
import PageHero from '../componentscopy/info/PageHero';
import Pagination from '../componentscopy/shop/Pagination';
import { BLOG_CATEGORIES } from '../data/blogPosts';
import { BRAND } from '../data/siteConfig';
import { useContent } from '../hooks/useContent';
import { getFeaturedPost } from '../utils/blog';

const POSTS_PER_PAGE = 6;

/** Route: /blog  (filters live in the URL: /blog?category=care&page=2) */
export default function Blog() {
  const { publishedPosts } = useContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category');
  const category = BLOG_CATEGORIES.some((item) => item.value === categoryParam) ? categoryParam : 'all';

  const filters = useMemo(
    () => [
      { value: 'all', label: 'All articles', count: publishedPosts.length },
      ...BLOG_CATEGORIES.map((item) => ({
        ...item,
        count: publishedPosts.filter((post) => post.category === item.value).length,
      })),
    ],
    [publishedPosts],
  );

  const featured = category === 'all' ? getFeaturedPost(publishedPosts) : null;
  const posts = publishedPosts.filter(
    (post) => post !== featured && (category === 'all' || post.category === category),
  );
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const visiblePosts = posts.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);

  // Changing the filter or page updates the URL and scrolls to the article grid.
  const updateParams = ({ nextCategory = category, nextPage = 1 }) => {
    const params = new URLSearchParams();
    if (nextCategory !== 'all') params.set('category', nextCategory);
    if (nextPage > 1) params.set('page', String(nextPage));
    setSearchParams(params, { state: { scrollTo: 'articles' } });
  };

  const currentFilter = filters.find((item) => item.value === category);

  return (
    <>
      <title>{`Blog | ${BRAND.name}`}</title>
      <meta name="description" content="Styling ideas, buying guides and furniture care tips from the Luxora design team." />

      <PageHero
        eyebrow="The Luxora Journal"
        label="Blog"
        title="Ideas for a beautiful home"
        text="Styling ideas, buying guides and care tips from our design team."
      />

      <Container className="py-12 lg:py-16">
        {featured && page === 1 && (
          <div className="mb-14 lg:mb-20">
            <FeaturedPost post={featured} />
          </div>
        )}

        <section id="articles" aria-labelledby="articles-title" className="scroll-mt-24">
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 id="articles-title" className="font-serif text-[30px] leading-tight text-ink sm:text-[36px]">
                {category === 'all' ? 'Latest articles' : currentFilter.label}
              </h2>
              <p className="mt-1 text-[13.5px] text-muted" role="status">
                {currentFilter.count} article{currentFilter.count === 1 ? '' : 's'}
                {totalPages > 1 && ` · Page ${page} of ${totalPages}`}
              </p>
            </div>

            <nav aria-label="Blog categories" className="min-w-0">
              <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:justify-end lg:overflow-visible lg:px-0">
                {filters.map((item) => {
                  const active = item.value === category;
                  return (
                    <li key={item.value} className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateParams({ nextCategory: item.value })}
                        className={`flex h-10 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium ${
                          active ? 'border-ink bg-ink text-white' : 'border-line bg-card text-ink hover:border-ink'
                        }`}
                      >
                        {item.label}
                        <span className={`text-[12px] ${active ? 'text-white/70' : 'text-muted'}`}>{item.count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
            {visiblePosts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>

          <div className="mt-12">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => updateParams({ nextPage })}
            />
          </div>
        </section>
      </Container>

      <NewsletterBand />
    </>
  );
}