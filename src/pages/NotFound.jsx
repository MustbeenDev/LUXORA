import { ArrowLeft, Compass } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import Container from '../componentscopy/common/Container';
import { BRAND } from '../data/siteConfig';

export default function NotFound({
  title = 'Page not found',
  message = 'The page you’re looking for doesn’t exist or may have moved.',
}) {
  const navigate = useNavigate();

  return (
    <Container className="flex min-h-[calc(100vh-200px)] items-center justify-center py-16 lg:py-24">
      <title>{`${title} | ${BRAND.name}`}</title>

      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-line bg-card text-olive">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.22em] text-gold">
          404
        </p>
        <h1 className="mt-3 font-serif text-[38px] leading-tight text-ink sm:text-[48px]">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-7 text-muted">
          {message}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-md border border-line bg-card px-6 text-[14px] font-semibold text-ink hover:border-olive sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Go back
          </button>
          <Link
            to="/shop"
            className="flex h-12 w-full items-center justify-center rounded-md bg-ink px-6 text-[14px] font-semibold text-white hover:bg-olive sm:w-auto"
          >
            Browse shop
          </Link>
        </div>
      </div>
    </Container>
  );
}