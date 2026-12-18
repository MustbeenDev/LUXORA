import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { getCategory, getDescendantSlugs, useCategoryTreeVersion } from '../../data/categoryTree';
import { HOME_CATEGORIES } from '../../data/homeContent';
import { useShop } from '../../hooks/useShop';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';
import SectionHeading from './SectionHeading';

/**
 * "Shop by Room" — large first tile + four smaller tiles. 👉 Images in src/data/homeContent.js
 * Only categories that are live in Admin → Categories are shown; each opens its category page.
 */
export default function CategoryGrid() {
  useCategoryTreeVersion();
  const { shopProducts: products } = useShop();
  const tiles = HOME_CATEGORIES.filter((tile) => getCategory(tile.value));
  if (!tiles.length) return null;
  const featureFirst = tiles.length === 5; // big first tile only when the 2×2 layout fills up

  return (
    <section id="categories" aria-labelledby="categories-title" className="scroll-mt-20 py-16 lg:py-24">
      <Container>
        <SectionHeading
          id="categories-title"
          eyebrow="Shop by Room"
          title="Find the right piece for every room"
        />

        <div className="grid auto-rows-[200px] grid-cols-2 gap-3 sm:auto-rows-[240px] sm:gap-4 lg:grid-cols-4 lg:auto-rows-[260px]">
          {tiles.map((category, index) => {
            const slugs = getDescendantSlugs(category.value);
            const count = products.filter((product) => slugs.has(product.category)).length;
            const big = featureFirst && index === 0;
            return (
              <Link
                key={category.value}
                to={`/category/${category.value}`}
                className={`group relative isolate overflow-hidden rounded-lg text-left ${big ? 'col-span-2 row-span-2' : ''}`}
              >
                <ImageWithFallback
                  src={category.image}
                  alt=""
                  fill
                  className="-z-20"
                  imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                  placeholderClassName="items-end justify-start p-4"
                />
                <span
                  className="absolute inset-0 -z-10 bg-linear-to-t from-ink/85 via-ink/25 to-transparent"
                  aria-hidden="true"
                />
                <span className="flex h-full flex-col justify-end p-5 text-white sm:p-6">
                  <span className="flex items-end justify-between gap-3">
                    <span>
                      <span className={`block font-serif leading-tight ${big ? 'text-[30px] sm:text-[38px]' : 'text-[22px] sm:text-[26px]'}`}>
                        {getCategory(category.value)?.name || category.label}
                      </span>
                      <span className="mt-1 block text-[12.5px] text-white/80">
                        {big ? `${category.blurb} · ` : ''}
                        {count} product{count === 1 ? '' : 's'}
                      </span>
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors group-hover:bg-gold">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </Container>
    </section>
  );
}