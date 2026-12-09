import { ArrowRight, Leaf, PackageCheck, PenTool } from 'lucide-react';
import { Link } from 'react-router';
import { BRAND_STORY } from '../../data/homeContent';
import Container from '../common/Container';
import ImageWithFallback from '../common/ImageWithFallback';

const ICONS = { materials: Leaf, design: PenTool, care: PackageCheck };

/** Image + philosophy text. 👉 Image: /public/images/story.jpg */
export default function BrandStory() {
  return (
    <section aria-labelledby="story-title" className="bg-sand/60 py-16 lg:py-24">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <ImageWithFallback
            src={BRAND_STORY.image}
            alt="Inside a calm living room"
            className="aspect-[4/5] w-full rounded-lg sm:aspect-[5/4] lg:aspect-[4/5]"
          />

          <div className="lg:pr-8">
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold">{BRAND_STORY.eyebrow}</p>
            <h2 id="story-title" className="mt-2 font-serif text-[34px] leading-[1.1] text-ink sm:text-[44px]">
              {BRAND_STORY.title}
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-muted">{BRAND_STORY.text}</p>

            <ul className="mt-8 space-y-5">
              {BRAND_STORY.values.map((value) => {
                const Icon = ICONS[value.icon] ?? Leaf;
                return (
                  <li key={value.title} className="flex gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-olive">
                      <Icon className="h-5 w-5" strokeWidth={1.7} />
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold text-ink">{value.title}</span>
                      <span className="block text-[13.5px] text-muted">{value.text}</span>
                    </span>
                  </li>
                );
              })}
            </ul>

            <Link
              to="/about"
              className="mt-9 inline-flex h-12 items-center gap-2 rounded-md bg-ink px-7 text-[14px] font-semibold text-white hover:bg-olive"
            >
              {BRAND_STORY.cta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}