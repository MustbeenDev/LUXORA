import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { getCategoryRows, getDescendantSlugs, useCategoryTreeVersion } from '../../data/categoryTree';
import { useShop } from '../../hooks/useShop';
import CategoryIcon from '../common/CategoryIcon';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';

const MAX_TILES = 16;

/**
 * "Categories" tile grid (Daraz-style) — the main categories and their sub-categories,
 * in the order set in Admin → Categories. Each tile shows a product photo from that
 * category (or its icon when it has no products yet) and opens the category page.
 */
export default function CategoryTiles() {
  useCategoryTreeVersion(); // re-render when the categories change
  const { shopProducts: products } = useShop();

  const tiles = getCategoryRows()
    .filter((category) => category.depth <= 1)
    .slice(0, MAX_TILES)
    .map((category) => {
      const slugs = getDescendantSlugs(category.slug);
      const inside = products.filter((product) => slugs.has(product.category));
      return { ...category, count: inside.length, image: inside.find((product) => product.image)?.image || '' };
    });

  if (!tiles.length) return null;

  return (
    <section id="all-categories" aria-labelledby="all-categories-title" className="scroll-mt-20 bg-page py-12 lg:py-16">
      <Container>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold">Browse</p>
            <h2 id="all-categories-title" className="mt-2 font-serif text-[30px] leading-[1.1] text-ink sm:text-[36px]">
              Categories
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
          >
            All products
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
          {tiles.map((tile) => (
            <li key={tile.slug}>
              <Link
                to={`/category/${tile.slug}`}
                className="group flex h-full flex-col items-center gap-2.5 rounded-lg border border-line bg-card px-2 pb-3.5 pt-4 text-center transition hover:-translate-y-0.5 hover:border-olive/40 hover:shadow-[0_12px_24px_-16px_rgba(36,35,31,0.35)]"
              >
                <span className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-sand text-olive sm:h-[72px] sm:w-[72px]">
                  {tile.image ? (
                    <ImageWithFallback
                      src={tile.image}
                      alt=""
                      fill
                      showLabel={false}
                      imgClassName="transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <CategoryIcon icon={tile.icon} slug={tile.slug} className="h-6 w-6" strokeWidth={1.6} />
                  )}
                </span>
                <span className="line-clamp-2 text-[12.5px] font-medium leading-tight text-ink group-hover:text-olive">
                  {tile.name}
                </span>
                <span className="-mt-1.5 text-[11px] text-muted">
                  {tile.count} item{tile.count === 1 ? '' : 's'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}