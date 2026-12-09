import { Link } from 'react-router';
import { formatPostDate, getBlogCategoryLabel, getPostPath, getReadTime } from '../../utils/blog';
import ImageWithFallback from '../common/ImageWithFallback';

/** Article card for grids. The whole card is clickable through the title link. */
export default function PostCard({ post, headingLevel = 'h3' }) {
  const Heading = headingLevel;

  return (
    <article className="group relative flex flex-col">
      <ImageWithFallback
        src={post.image}
        alt=""
        className="aspect-[4/3] w-full rounded-lg"
        imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <div className="flex flex-1 flex-col pt-5">
        <p className="text-[11.5px] font-medium uppercase tracking-[0.14em] text-gold">
          {getBlogCategoryLabel(post.category)}
        </p>
        <Heading className="mt-2 font-serif text-[22px] leading-snug text-ink">
          <Link
            to={getPostPath(post)}
            className="after:absolute after:inset-0 after:content-[''] group-hover:text-olive focus-visible:outline-none"
          >
            {post.title}
          </Link>
        </Heading>
        <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-muted">{post.excerpt}</p>
        <p className="mt-auto pt-4 text-[12.5px] text-muted">
          {formatPostDate(post.date)} · {getReadTime(post)} min read
        </p>
      </div>
    </article>
  );
}