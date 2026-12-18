import { ArrowRight } from 'lucide-react';
import { HOME_HERO } from '../../data/homeContent';
import { scrollToSection } from '../../utils/scroll';
import { useGoToShop } from '../../hooks/useGoToShop';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';

/** Full-width hero. 👉 Image: /public/images/home-hero.jpg */
export default function HomeHero() {
  const goToShop = useGoToShop();

  return (
    <section aria-label="Welcome" className="relative isolate overflow-hidden bg-ink text-white">
      <ImageWithFallback
        src={HOME_HERO.image}
        alt=""
        tone="dark"
        fill
        loading="eager"
        className="-z-20"
        placeholderClassName="items-end justify-start pr-5 pt-5 sm:justify-center sm:pr-[16%] sm:pt-0"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/80 via-40% to-ink/10"
        aria-hidden="true"
      />

      <Container className="flex min-h-[480px] items-center py-16 sm:min-h-[540px] lg:min-h-[600px]">
        <div className="max-w-[600px] lg:pl-8">
          <p className="text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold sm:text-[13.5px]">
            {HOME_HERO.eyebrow}
          </p>
          <h1 className="mt-4 font-serif text-[42px] leading-[1.05] sm:text-[56px] lg:text-[64px]">
            {HOME_HERO.title[0]}
            <br />
            {HOME_HERO.title[1]}
          </h1>
          <p className="mt-5 max-w-[480px] text-[15px] leading-relaxed text-white/85 sm:text-[16px]">
            {HOME_HERO.description}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => goToShop({ type: 'reset' })}
              className="inline-flex h-12 items-center gap-2 rounded-md bg-gold px-7 text-[14px] font-semibold text-white hover:bg-sand hover:text-ink"
            >
              {HOME_HERO.primaryCta}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(document.getElementById('all-categories') ? 'all-categories' : 'categories')}
              className="inline-flex h-12 items-center rounded-md border border-white/40 px-7 text-[14px] font-semibold text-white hover:border-white hover:bg-white hover:text-ink"
            >
              {HOME_HERO.secondaryCta}
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}