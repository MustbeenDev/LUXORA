import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { BRAND } from '../data/siteConfig';
import Container from '../componentscopy/common/Container';

export default function NotFound({
  title = 'Page not found',
  message = 'The page you are looking for has moved or no longer exists.',
}) {
  return (
    <Container className="flex flex-col items-center py-24 text-center lg:py-32">
      <title>{`${title} | ${BRAND.name}`}</title>
      <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-gold">404</p>
      <h1 className="mt-3 font-serif text-[36px] leading-tight text-ink sm:text-[44px]">{title}</h1>
      <p className="mt-3 max-w-md text-[14px] text-muted">{message}</p>
      <Link
        to="/"
        className="mt-8 inline-flex h-11 items-center gap-2 rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Shop
      </Link>
    </Container>
  );
}