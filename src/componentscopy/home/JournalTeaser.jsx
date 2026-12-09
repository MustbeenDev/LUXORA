import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useContent } from '../../hooks/useContent';
import PostCard from '../blog/PostCard';
import Container from '../common/Container';
import SectionHeading from './SectionHeading';

/** Home page: the three newest blog articles. */
export default function JournalTeaser() {
  const { publishedPosts } = useContent();
  if (!publishedPosts.length) return null;

  return (
    <section aria-labelledby="journal-title" className="pt-16 lg:pt-24">
      <Container>
        <SectionHeading
          id="journal-title"
          eyebrow="From the Journal"
          title="Ideas for a beautiful home"
          aside={
            <Link to="/blog" className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink hover:text-olive">
              Read the Blog
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <div className="grid gap-x-6 gap-y-12 md:grid-cols-3 lg:gap-x-8">
          {publishedPosts.slice(0, 3).map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      </Container>
    </section>
  );
}