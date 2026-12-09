import { ArrowRight, Clock, Hammer, Handshake, Leaf, MapPin, PenTool } from 'lucide-react';
import { Link } from 'react-router';
import Container from '../componentscopy/common/Container';
import ImageWithFallback from '../componentscopy/common/ImageWithFallback';
import SectionHeading from '../componentscopy/home/SectionHeading';
import PageHero from '../componentscopy/info/PageHero';
import {
  ABOUT_HERO,
  ABOUT_PROCESS,
  ABOUT_SHOWROOM,
  ABOUT_STATS,
  ABOUT_STORY,
  ABOUT_VALUES,
} from '../data/aboutContent';
import { BRAND, SUPPORT } from '../data/siteConfig';

const VALUE_ICONS = { materials: Leaf, craft: Hammer, design: PenTool, people: Handshake };

/** Route: /about */
export default function About() {
  return (
    <>
      <title>{`About Us | ${BRAND.name}`}</title>
      <meta name="description" content={ABOUT_HERO.text} />

      <PageHero eyebrow={ABOUT_HERO.eyebrow} label="About Us" title={ABOUT_HERO.title} text={ABOUT_HERO.text} />

      {/* Wide photo + numbers */}
      <Container className="pt-10 lg:pt-14">
        <ImageWithFallback
          src={ABOUT_HERO.image}
          alt="A calm living room furnished with Luxora pieces"
          loading="eager"
          className="aspect-[4/3] w-full rounded-lg sm:aspect-[16/7]"
        />
        <dl className="relative mx-auto -mt-10 grid w-[calc(100%-2rem)] max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line shadow-[0_24px_50px_-30px_rgba(36,35,31,0.35)] sm:-mt-14 lg:grid-cols-4">
          {ABOUT_STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center bg-card px-4 py-6 text-center sm:py-8">
              <dt className="order-2 mt-1 text-[12.5px] text-muted sm:text-[13px]">{stat.label}</dt>
              <dd className="order-1 font-serif text-[32px] leading-none text-ink sm:text-[40px]">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </Container>

      {/* Story */}
      <section aria-labelledby="story-title" className="py-16 lg:py-24">
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="lg:pl-8">
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold">{ABOUT_STORY.eyebrow}</p>
            <h2 id="story-title" className="mt-2 font-serif text-[34px] leading-[1.1] text-ink sm:text-[44px]">
              {ABOUT_STORY.title}
            </h2>
            {ABOUT_STORY.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="mt-5 text-[15px] leading-relaxed text-muted">
                {paragraph}
              </p>
            ))}
            <Link
              to="/shop"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-md bg-ink px-7 text-[14px] font-semibold text-white hover:bg-olive"
            >
              Explore the Collection
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ImageWithFallback
            src={ABOUT_STORY.image}
            alt="A maker finishing a wooden chair in our workshop"
            className="order-first aspect-[4/5] w-full rounded-lg sm:aspect-[5/4] lg:order-none lg:aspect-[4/5]"
          />
        </Container>
      </section>

      {/* Values */}
      <section aria-labelledby="values-title" className="bg-card py-16 lg:py-24">
        <Container>
          <SectionHeading
            id="values-title"
            eyebrow="What We Believe"
            title="Good design should last"
            align="center"
          />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {ABOUT_VALUES.map((value) => {
              const Icon = VALUE_ICONS[value.icon] ?? Leaf;
              return (
                <li key={value.title} className="rounded-lg border border-line bg-page p-6 lg:p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-olive">
                    <Icon className="h-5 w-5" strokeWidth={1.7} />
                  </span>
                  <h3 className="mt-5 font-serif text-[22px] text-ink">{value.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">{value.text}</p>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* Process */}
      <section aria-labelledby="process-title" className="py-16 lg:py-24">
        <Container>
          <SectionHeading id="process-title" eyebrow="How We Work" title="From sketch to your living room" />
          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {ABOUT_PROCESS.map((step, index) => (
              <li key={step.title} className="border-t-2 border-ink pt-5">
                <span className="font-serif text-[40px] leading-none text-gold">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-[17px] font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Showroom */}
      <section aria-labelledby="showroom-title" className="pb-16 lg:pb-24">
        <Container>
          <div className="grid overflow-hidden rounded-lg bg-ink text-white lg:grid-cols-2">
            <ImageWithFallback
              src={ABOUT_SHOWROOM.image}
              alt="Inside the Luxora showroom"
              tone="dark"
              className="aspect-[4/3] w-full lg:aspect-auto lg:h-full lg:min-h-[420px]"
            />
            <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-14">
              <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-gold">{ABOUT_SHOWROOM.eyebrow}</p>
              <h2 id="showroom-title" className="mt-2 font-serif text-[32px] leading-tight sm:text-[40px]">
                {ABOUT_SHOWROOM.title}
              </h2>
              <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-white/75">{ABOUT_SHOWROOM.text}</p>
              <ul className="mt-6 space-y-3 text-[14px] text-white/90">
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span>{SUPPORT.address.join(', ')}</span>
                </li>
                <li className="flex gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span>{SUPPORT.hours}</span>
                </li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={SUPPORT.mapHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-md bg-gold px-6 text-[14px] font-semibold text-white hover:bg-sand hover:text-ink"
                >
                  Get Directions
                </a>
                <Link
                  to="/contact"
                  className="inline-flex h-12 items-center rounded-md border border-white/40 px-6 text-[14px] font-semibold text-white hover:border-white hover:bg-white hover:text-ink"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}