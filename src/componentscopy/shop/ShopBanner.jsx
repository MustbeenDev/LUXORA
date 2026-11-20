import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_AUTOPLAY_MS, HERO_SLIDES } from '../../data/heroSlides';
import { scrollToSection } from '../../utils/scroll';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Full-width hero carousel with autoplay, arrows and dot navigation. */
export default function ShopBanner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slideCount = HERO_SLIDES.length;

  const goTo = useCallback(
    (index) => setActiveIndex((index + slideCount) % slideCount),
    [slideCount],
  );

  useEffect(() => {
    if (paused || slideCount < 2 || prefersReducedMotion()) return undefined;
    const timer = setInterval(
      () => setActiveIndex((index) => (index + 1) % slideCount),
      HERO_AUTOPLAY_MS,
    );
    return () => clearInterval(timer);
  }, [paused, slideCount, activeIndex]);

  const arrowClasses =
    'flex h-[27px] w-[27px] items-center justify-center rounded-full bg-ink/80 text-white ring-1 ring-white/15 hover:bg-gold';

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className="relative isolate overflow-hidden bg-ink text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Background images (cross-fade). 👉 Image paths live in src/data/heroSlides.js */}
      {HERO_SLIDES.map((slide, index) => (
        <ImageWithFallback
          key={slide.id}
          src={slide.image}
          alt=""
          tone="dark"
          fill
          loading={index === 0 ? 'eager' : 'lazy'}
          placeholderClassName="items-end justify-start pr-5 pt-5 sm:justify-center sm:pr-[18%] sm:pt-0"
          className={`-z-20 transition-opacity duration-700 ${
            index === activeIndex ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {/* Dark fade on the left keeps the copy readable over any photo */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-ink from-0% via-ink/80 via-35% to-ink/0 to-65%"
        aria-hidden="true"
      />

      <Container>
        <div className="relative flex min-h-[340px] flex-col justify-center pb-16 pt-8 sm:min-h-[300px] lg:min-h-[245px] lg:pb-[12px] lg:pl-8 lg:pt-[22px]">
          {/* All slides share one grid cell so the height never jumps */}
          <div className="grid">
            {HERO_SLIDES.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <div
                  key={slide.id}
                  aria-hidden={!isActive}
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${slideCount}`}
                  className={`col-start-1 row-start-1 transition-all duration-700 ${
                    isActive ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0'
                  }`}
                >
                  <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-gold sm:text-[13.5px]">
                    {slide.eyebrow}
                  </p>
                  <h1 className="mt-2 font-serif text-[32px] leading-[1.08] text-white sm:text-[38px] lg:mt-[9px] lg:text-[42px] lg:leading-[44px]">
                    {slide.title[0]}
                    <br />
                    {slide.title[1]}
                  </h1>
                  <p className="mt-3 max-w-[560px] text-[14px] leading-snug text-white/90 lg:mt-[12px] lg:text-[13.5px]">
                    {slide.description}
                  </p>
                  <button
                    type="button"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => scrollToSection('products')}
                    className="mt-4 inline-flex h-[29px] items-center gap-2 rounded-md bg-gold px-3.5 text-[11.5px] font-medium text-white hover:bg-sand hover:text-ink lg:mt-[15px]"
                  >
                    {slide.cta}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Dots */}
          <div className="mt-[15px] flex items-center gap-2 pl-0.5" role="tablist" aria-label="Choose slide">
            {HERO_SLIDES.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={`Go to slide ${index + 1}`}
                onClick={() => goTo(index)}
                className={`h-[7px] w-[7px] rounded-full border border-white ${
                  index === activeIndex ? 'bg-white' : 'bg-transparent hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>
      </Container>

      {/* Arrows — bottom-left on wide screens (as in the reference), bottom-right otherwise */}
      <div className="absolute bottom-4 right-4 flex gap-1.5 sm:right-6 lg:bottom-[21px] lg:right-8 3xl:left-[27px] 3xl:right-auto">
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          aria-label="Previous slide"
          className={arrowClasses}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
        </button>
        <button
          type="button"
          onClick={() => goTo(activeIndex + 1)}
          aria-label="Next slide"
          className={arrowClasses}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </div>
    </section>
  );
}
