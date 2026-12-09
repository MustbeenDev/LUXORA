import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { formatPostDate, getBlogCategoryLabel, getPostPath, getReadTime } from '../../utils/blog';
import ImageWithFallback from '../common/ImageWithFallback';

/** Large card for the featured article at the top of the blog. */
export default function FeaturedPost({ post }) {
  return (
    <article className="group relative grid overflow-hidden rounded-lg border border-line bg-card lg:grid-cols-[1.25fr_1fr]">
      <ImageWithFallback
        src={post.image}
        alt=""
        loading="eager"
        className="aspect-[16/10] w-full lg:aspect-auto lg:h-full lg:min-h-[420px]"
        imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
        <p className="flex flex-wrap items-center gap-3 text-[11.5px] font-medium uppercase tracking-[0.14em] text-gold">
          <span className="rounded-full bg-gold/15 px-2.5 py-1 tracking-[0.1em] text-ink">Featured</span>
          {getBlogCategoryLabel(post.category)}
        </p>
        <h2 className="mt-4 font-serif text-[30px] leading-[1.12] text-ink sm:text-[38px]">
          <Link
            to={getPostPath(post)}
            className="after:absolute after:inset-0 after:content-[''] group-hover:text-olive focus-visible:outline-none"
          >
            {post.title}
          </Link>
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{post.excerpt}</p>
        <p className="mt-5 text-[13px] text-muted">
          {post.author} · {formatPostDate(post.date)} · {getReadTime(post)} min read
        </p>
        <span className="mt-7 inline-flex items-center gap-2 text-[14px] font-semibold text-ink group-hover:text-olive">
          Read article
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </article>
  );
}