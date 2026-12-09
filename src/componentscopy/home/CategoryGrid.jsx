import { ArrowUpRight } from 'lucide-react';
import { HOME_CATEGORIES } from '../../data/homeContent';
import { useGoToShop } from '../../hooks/useGoToShop';
import { useShop } from '../../hooks/useShop';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';
import SectionHeading from './SectionHeading';

/** "Shop by Category" — large first tile + four smaller tiles. 👉 Images in src/data/homeContent.js */
export default function CategoryGrid() {
  const { facetCounts } = useShop();
  const goToShop = useGoToShop();

  return (
    <section id="categories" aria-labelledby="categories-title" className="scroll-mt-20 py-16 lg:py-24">
      <Container>
        <SectionHeading
          id="categories-title"
          eyebrow="Shop by Category"
          title="Find the right piece for every room"
        />

        <div className="grid auto-rows-[200px] grid-cols-2 gap-3 sm:auto-rows-[240px] sm:gap-4 lg:grid-cols-4 lg:auto-rows-[260px]">
          {HOME_CATEGORIES.map((category, index) => {
            const count = facetCounts.categories[category.value] ?? 0;
            return (
              <button
                key={category.value}
                type="button"
                onClick={() => goToShop({ type: 'category', value: category.value })}
                className={`group relative isolate overflow-hidden rounded-lg text-left ${
                  index === 0 ? 'col-span-2 row-span-2' : ''
                }`}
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
                      <span className={`block font-serif leading-tight ${index === 0 ? 'text-[30px] sm:text-[38px]' : 'text-[22px] sm:text-[26px]'}`}>
                        {category.label}
                      </span>
                      <span className="mt-1 block text-[12.5px] text-white/80">
                        {index === 0 ? `${category.blurb} · ` : ''}
                        {count} product{count === 1 ? '' : 's'}
                      </span>
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors group-hover:bg-gold">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </Container>
    </section>
  );
}