import { Link, useParams } from 'react-router';
import Container from '../componentscopy/common/Container';
import CookiePreferences from '../componentscopy/info/CookiePreferences';
import PageHero from '../componentscopy/info/PageHero';
import SupportCta from '../componentscopy/info/SupportCta';
import { POLICIES, getPolicy } from '../data/policies';
import { BRAND } from '../data/siteConfig';
import NotFound from './NotFound';

// Dates are read at local noon so time zones never shift them to the previous day.
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/** Renders one block from src/data/policies.js: a paragraph or a (numbered) list. */
function Block({ block }) {
  if (typeof block === 'string') {
    return <p className="text-[15px] leading-[1.75] text-muted">{block}</p>;
  }

  const ListTag = block.ordered ? 'ol' : 'ul';
  return (
    <ListTag className="space-y-2.5">
      {block.list.map((item, index) => (
        <li key={item} className="flex gap-3 text-[15px] leading-[1.7] text-muted">
          {block.ordered ? (
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sand text-[12px] font-semibold text-ink">
              {index + 1}
            </span>
          ) : (
            <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
          )}
          <span>{item}</span>
        </li>
      ))}
    </ListTag>
  );
}

/** Route: /policies/:slug — privacy, terms, shipping, returns, cookies */
export default function Policy() {
  const { slug } = useParams();
  const policy = getPolicy(slug);

  if (!policy) return <NotFound />;

  return (
    <>
      <title>{`${policy.title} | ${BRAND.name}`}</title>
      <meta name="description" content={policy.summary} />

      <PageHero eyebrow="Policies" title={policy.title} text={policy.summary} crumbs={[{ label: 'Policies' }]}>
        <p className="mt-4 text-[12.5px] text-muted">
          Last updated: <span className="font-medium text-ink">{dateFormat.format(new Date(`${policy.updated}T12:00:00`))}</span>
        </p>
      </PageHero>

      <Container className="py-12 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[270px_minmax(0,1fr)]">
          <aside className="min-w-0 lg:sticky lg:top-[86px] lg:self-start">
            <nav aria-label="Policies">
              <p className="mb-2 hidden text-[12px] font-medium uppercase tracking-[0.14em] text-gold lg:block">Policies</p>
              <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
                {POLICIES.map((item) => {
                  const active = item.slug === policy.slug;
                  return (
                    <li key={item.slug} className="shrink-0">
                      <Link
                        to={`/policies/${item.slug}`}
                        aria-current={active ? 'page' : undefined}
                        className={`flex h-10 items-center whitespace-nowrap rounded-full border px-4 text-[13px] font-medium lg:h-11 lg:rounded-md lg:px-3.5 ${
                          active
                            ? 'border-ink bg-ink text-white'
                            : 'border-line bg-card text-ink hover:border-ink lg:border-transparent lg:bg-transparent lg:hover:border-line lg:hover:bg-card'
                        }`}
                      >
                        {item.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <nav aria-label="On this page" className="mt-8 hidden border-t border-line pt-6 lg:block">
              <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.14em] text-gold">On this page</p>
              <ul className="space-y-2.5 text-[13px]">
                {policy.sections.map((section) => (
                  <li key={section.id}>
                    <Link to={`#${section.id}`} className="text-muted hover:text-ink">
                      {section.heading}
                    </Link>
                  </li>
                ))}
                {policy.showCookieSettings && (
                  <li>
                    <Link to="#cookie-preferences" className="font-medium text-ink hover:text-olive">
                      Cookie settings
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          </aside>

          <div className="min-w-0">
            <article className="rounded-lg border border-line bg-card px-5 py-8 sm:px-10 sm:py-10">
              <div className="space-y-10">
                {policy.sections.map((section, index) => (
                  <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-24">
                    <h2 id={`${section.id}-title`} className="flex items-baseline gap-3 font-serif text-[24px] leading-tight text-ink sm:text-[26px]">
                      <span className="font-sans text-[13px] font-semibold text-gold">{String(index + 1).padStart(2, '0')}</span>
                      {section.heading}
                    </h2>
                    <div className="mt-4 space-y-4">
                      {section.blocks.map((block) => (
                        <Block key={typeof block === 'string' ? block : block.list[0]} block={block} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </article>

            {policy.showCookieSettings && (
              <div className="mt-6">
                <CookiePreferences />
              </div>
            )}

            <SupportCta className="mt-10" title="Questions about this policy?" />
          </div>
        </div>
      </Container>
    </>
  );
}