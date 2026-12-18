import Container from '../componentscopy/common/Container';
import BrandStory from '../componentscopy/home/BrandStory';
import CategoryGrid from '../componentscopy/home/CategoryGrid';
import CategoryTiles from '../componentscopy/home/CategoryTiles';
import FeatureStrip from '../componentscopy/home/FeatureStrip';
import HomeHero from '../componentscopy/home/HomeHero';
import JournalTeaser from '../componentscopy/home/JournalTeaser';
import NewsletterBand from '../componentscopy/home/NewsletterBand';
import ProductShowcase from '../componentscopy/home/ProductShowcase';
import PromoBanners from '../componentscopy/home/PromoBanners';
import ProductRail from '../componentscopy/product/ProductRail';
import { BRAND } from '../data/siteConfig';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { useShop } from '../hooks/useShop';
import { Link } from 'react-router';
import ProductCard from '../componentscopy/shop/ProductCard';
import { isOfferActive } from '../utils/offers';

/** Route: / */
export default function Home() {
  const { products } = useShop();
  const recentlyViewed = useRecentlyViewed(null, products);

  return (
    <>
      <title>{`${BRAND.name} — Modern Furniture & Living`}</title>
      <meta name="description" content={BRAND.description} />

      <HomeHero />
      <FeatureStrip />
      <CategoryTiles />
      {products.filter((product) => isOfferActive(product)).length > 0 && (
        <Container className="py-16 lg:py-20">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B99562]">For a limited time</p>
              <h2 className="mt-2 font-serif text-[28px] text-ink sm:text-[34px]">Limited-Time Offers</h2>
              <p className="mt-2 text-[13.5px] text-muted">Exceptional pieces, available until the offer ends.</p>
            </div>
            <Link to="/offers" className="shrink-0 text-[13px] font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">View all offers</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {products.filter((product) => isOfferActive(product)).slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </Container>
      )}
      <ProductShowcase />
      <CategoryGrid />
      <PromoBanners />
      <BrandStory />
      <JournalTeaser />

      {recentlyViewed.length > 0 && (
        <Container className="-mb-2">
          <ProductRail title="Recently Viewed" products={recentlyViewed} viewAllTo="/shop" />
        </Container>
      )}

      <NewsletterBand />
    </>
  );
}