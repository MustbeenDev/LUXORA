import { ArrowRight } from 'lucide-react';
import { HOME_PROMOS } from '../../data/homeContent';
import { useGoToShop } from '../../hooks/useGoToShop';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';

/** Two promotional cards side by side. 👉 Images: promo-sale.jpg, promo-new.jpg */
export default function PromoBanners() {
  const goToShop = useGoToShop();

  return (
    <section aria-label="Offers" className="py-16 lg:py-24">
      <Container>
        <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
          {HOME_PROMOS.map((promo) => (
            <article
              key={promo.id}
              className="group relative isolate flex min-h-[340px] overflow-hidden rounded-lg bg-ink text-white sm:min-h-[400px]"
            >
              <ImageWithFallback
                src={promo.image}
                alt=""
                tone="dark"
                fill
                className="-z-20"
                imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                placeholderClassName="items-end justify-start p-5"
              />
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink/90 via-ink/40 to-transparent" aria-hidden="true" />
              <div className="mt-auto p-7 sm:p-9">
                <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold">{promo.eyebrow}</p>
                <h3 className="mt-2 max-w-sm font-serif text-[30px] leading-tight sm:text-[36px]">{promo.title}</h3>
                <p className="mt-2 max-w-sm text-[14px] text-white/80">{promo.text}</p>
                <button
                  type="button"
                  onClick={() => goToShop(promo.action)}
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-white px-6 text-[13.5px] font-semibold text-ink hover:bg-gold hover:text-white"
                >
                  {promo.cta}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}