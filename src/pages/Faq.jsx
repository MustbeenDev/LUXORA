import { useMemo, useState } from 'react';
import { CreditCard, LayoutGrid, RotateCcw, Search, SearchX, Sofa, Truck, UserRound, X } from 'lucide-react';
import Container from '../componentscopy/common/Container';
import FaqAccordion from '../componentscopy/info/FaqAccordion';
import PageHero from '../componentscopy/info/PageHero';
import SupportCta from '../componentscopy/info/SupportCta';
import { FAQ_GROUPS } from '../data/faqs';
import { BRAND } from '../data/siteConfig';

const ICONS = { orders: CreditCard, shipping: Truck, returns: RotateCcw, products: Sofa, account: UserRound };
const TOTAL = FAQ_GROUPS.reduce((sum, group) => sum + group.items.length, 0);
const CATEGORIES = [
  { id: 'all', label: 'All questions', Icon: LayoutGrid, count: TOTAL },
  ...FAQ_GROUPS.map((group) => ({ id: group.id, label: group.label, Icon: ICONS[group.icon], count: group.items.length })),
];

/** Route: /faq (each group can be linked directly, e.g. /faq#shipping) */
export default function Faq() {
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState('all');
  const search = query.trim().toLowerCase();

  const groups = useMemo(
    () =>
      FAQ_GROUPS.filter((group) => activeGroup === 'all' || group.id === activeGroup)
        .map((group) => ({
          ...group,
          items: search
            ? group.items.filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(search))
            : group.items,
        }))
        .filter((group) => group.items.length > 0),
    [activeGroup, search],
  );
  const resultCount = groups.reduce((sum, group) => sum + group.items.length, 0);

  const clearAll = () => {
    setQuery('');
    setActiveGroup('all');
  };

  return (
    <>
      <title>{`FAQs | ${BRAND.name}`}</title>
      <meta name="description" content="Answers about orders, payment, delivery, returns, products and your account." />

      <PageHero
        eyebrow="Help Centre"
        label="FAQs"
        title="Frequently asked questions"
        text="Quick answers about orders, delivery, returns and caring for your furniture."
      >
        <form role="search" onSubmit={(event) => event.preventDefault()} className="relative mt-7 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search questions, e.g. delivery, refund, JazzCash"
            aria-label="Search questions"
            className="h-13 w-full rounded-full border border-line bg-card pl-12 pr-12 text-[14px] text-ink shadow-[0_12px_30px_-24px_rgba(36,35,31,0.5)] placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-page hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>
      </PageHero>

      <Container className="py-12 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
          {/* Categories: scrollable chips on mobile, sticky list on desktop */}
          <nav aria-label="FAQ categories" className="min-w-0 lg:sticky lg:top-[86px] lg:self-start">
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
              {CATEGORIES.map(({ id, label, Icon, count }) => {
                const active = activeGroup === id;
                return (
                  <li key={id} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveGroup(id)}
                      className={`flex h-10 w-full items-center gap-2.5 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium lg:h-11 lg:rounded-md lg:px-3.5 ${
                        active
                          ? 'border-ink bg-ink text-white'
                          : 'border-line bg-card text-ink hover:border-ink lg:border-transparent lg:bg-transparent lg:hover:border-line lg:hover:bg-card'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                      {label}
                      <span className={`ml-auto pl-2 text-[12px] ${active ? 'text-white/70' : 'text-muted'}`}>{count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div>
            {search && (
              <p className="mb-6 text-[14px] text-muted" role="status">
                {resultCount} result{resultCount === 1 ? '' : 's'} for{' '}
                <span className="font-semibold text-ink">“{query.trim()}”</span>
              </p>
            )}

            {groups.length === 0 ? (
              <div className="flex flex-col items-center rounded-lg border border-dashed border-line bg-card/60 px-6 py-14 text-center">
                <SearchX className="h-10 w-10 text-muted" strokeWidth={1.5} />
                <h2 className="mt-4 font-serif text-[24px] text-ink">No matching questions</h2>
                <p className="mt-2 max-w-sm text-[14px] text-muted">
                  Try another word, or ask us directly — we’re happy to help.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-6 inline-flex h-11 items-center rounded-md border border-ink px-6 text-[13.5px] font-semibold text-ink hover:bg-ink hover:text-white"
                >
                  Show all questions
                </button>
              </div>
            ) : (
              <div className="space-y-10">
                {groups.map((group) => (
                  <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="scroll-mt-24">
                    <h2 id={`${group.id}-title`} className="mb-4 font-serif text-[26px] leading-tight text-ink sm:text-[30px]">
                      {group.label}
                    </h2>
                    <FaqAccordion key={search} items={group.items} idPrefix={`faq-${group.id}`} />
                  </section>
                ))}
              </div>
            )}

            <SupportCta className="mt-12" title="Can’t find your answer?" />
          </div>
        </div>
      </Container>
    </>
  );
}