import Container from '../componentscopy/common/Container';
import ProductCard from '../componentscopy/shop/ProductCard';
import { BRAND } from '../data/siteConfig';
import { useShop } from '../hooks/useShop';
import { isOfferActive } from '../utils/offers';

export default function Offers() {
  const { products } = useShop();
  const offers = products.filter((product) => isOfferActive(product));
  return (
    <Container className="pb-16 lg:pb-20">
      <title>{`Limited-Time Offers | ${BRAND.name}`}</title>
      <header className="py-10 text-center sm:py-14">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#B99562]">Exclusive Selection</p>
        <h1 className="mt-3 font-serif text-[36px] leading-none text-ink sm:text-[48px]">Limited-Time Offers</h1>
        <p className="mx-auto mt-4 max-w-xl text-[14px] leading-relaxed text-muted">Discover considered pieces available for a limited time at exceptional prices.</p>
      </header>
      {offers.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {offers.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-line bg-card px-6 py-16 text-center">
          <h2 className="font-serif text-[28px] text-ink">No active offers right now</h2>
          <p className="mt-2 text-[14px] text-muted">New limited-time selections will appear here.</p>
        </div>
      )}
    </Container>
  );
}
