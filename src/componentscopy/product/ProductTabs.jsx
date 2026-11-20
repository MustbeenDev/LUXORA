import { Check } from 'lucide-react';
import { getCategoryLabel, getMaterialLabels } from '../../utils/product';
import ProductReviews from './ProductReviews';

const KG_TO_LB = 2.20462;

function SpecRow({ label, children }) {
  return (
    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-6 sm:px-5">
      <dt className="text-[13px] font-medium text-ink">{label}</dt>
      <dd className="text-[13px] text-muted">{children}</dd>
    </div>
  );
}

function DescriptionPanel({ product, details }) {
  const materials = getMaterialLabels(product);
  const highlights = [
    materials.length ? `Made with ${materials.join(' & ').toLowerCase()}` : product.subtitle,
    `Available in ${details.finishes.length} finish${details.finishes.length > 1 ? 'es' : ''}`,
    details.assembly.split('.')[0],
    `${details.warrantyYears}-year warranty`,
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="max-w-2xl">
        <p className="text-[14.5px] leading-relaxed text-ink">{product.description}</p>
        {details.story && <p className="mt-4 text-[14px] leading-relaxed text-muted">{details.story}</p>}
        <ul className="mt-6 space-y-2.5">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-[13.5px] text-ink">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-olive" strokeWidth={2.4} />
              {item}
            </li>
          ))}
        </ul>
      </div>

      {details.size && (
        <div className="rounded-md border border-line bg-card p-5">
          <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-gold">Dimensions</p>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            {['Width', 'Depth', 'Height'].map((label, index) => (
              <div key={label} className="rounded-md bg-page px-2 py-4">
                <dt className="text-[11.5px] text-muted">{label}</dt>
                <dd className="mt-1 font-serif text-[24px] leading-none text-ink">
                  {details.size[index]}
                  <span className="ml-0.5 font-sans text-[12px] text-muted">cm</span>
                </dd>
                <dd className="mt-1 text-[11px] text-muted">{details.sizeInches[index]} in</dd>
              </div>
            ))}
          </dl>
          {details.weight && (
            <p className="mt-4 text-center text-[12.5px] text-muted">
              Weight: <span className="font-medium text-ink">{details.weight} kg</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function SpecificationsPanel({ product, details }) {
  const materials = getMaterialLabels(product);
  return (
    <dl className="max-w-3xl divide-y divide-line overflow-hidden rounded-md border border-line bg-card">
      {details.size && (
        <SpecRow label="Dimensions (W × D × H)">
          {details.size.join(' × ')} cm ({details.sizeInches.join(' × ')} in)
        </SpecRow>
      )}
      {details.weight && (
        <SpecRow label="Weight">
          {details.weight} kg ({Math.round(details.weight * KG_TO_LB * 10) / 10} lb)
        </SpecRow>
      )}
      <SpecRow label="Materials">{materials.length ? materials.join(', ') : product.subtitle}</SpecRow>
      <SpecRow label="Finish options">{details.finishes.map((finish) => finish.label).join(', ')}</SpecRow>
      <SpecRow label="Category">{getCategoryLabel(product.category)}</SpecRow>
      <SpecRow label="Assembly">{details.assembly}</SpecRow>
      <SpecRow label="Warranty">{details.warrantyYears} year{details.warrantyYears > 1 ? 's' : ''}</SpecRow>
      <SpecRow label="SKU">{details.sku}</SpecRow>
    </dl>
  );
}

function CarePanel({ details }) {
  return (
    <div className="grid max-w-4xl gap-8 md:grid-cols-2">
      <div>
        <h3 className="font-serif text-[20px] text-ink">Care instructions</h3>
        <ul className="mt-3 space-y-3">
          {details.care.map((item) => (
            <li key={item.label} className="text-[13.5px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">{item.label}: </span>
              {item.text}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-serif text-[20px] text-ink">Assembly & delivery</h3>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{details.assembly}</p>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          Estimated delivery: <span className="font-medium text-ink">{details.deliveryWindow}</span>. Large
          pieces are delivered to the room of your choice.
        </p>
      </div>
    </div>
  );
}

/**
 * Description / Specifications / Care & Assembly / Reviews.
 * `activeTab` is controlled by the page so "Write a review" can open the Reviews tab.
 */
export default function ProductTabs({
  product,
  details,
  reviewData,
  activeTab,
  onTabChange,
  reviewFormOpen,
  onReviewFormOpenChange,
}) {
  const tabs = [
    { id: 'description', label: 'Description' },
    { id: 'specifications', label: 'Specifications' },
    { id: 'care', label: 'Care & Assembly' },
    { id: 'reviews', label: `Reviews (${reviewData.count})` },
  ];

  const handleKeyDown = (event) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    const index = tabs.findIndex((tab) => tab.id === activeTab);
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    onTabChange(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  return (
    <section id="product-tabs" className="mt-14 scroll-mt-[80px] lg:mt-20">
      <div
        role="tablist"
        aria-label="Product information"
        onKeyDown={handleKeyDown}
        className="flex gap-7 overflow-x-auto border-b border-line [scrollbar-width:none] sm:gap-10"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              className={`relative shrink-0 whitespace-nowrap pb-3 text-[14px] font-medium after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:rounded-full after:bg-ink after:transition-opacity ${
                active ? 'text-ink after:opacity-100' : 'text-muted after:opacity-0 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="pt-8"
      >
        {activeTab === 'description' && <DescriptionPanel product={product} details={details} />}
        {activeTab === 'specifications' && <SpecificationsPanel product={product} details={details} />}
        {activeTab === 'care' && <CarePanel details={details} />}
        {activeTab === 'reviews' && (
          <ProductReviews
            productName={product.name}
            reviewData={reviewData}
            formOpen={reviewFormOpen}
            onFormOpenChange={onReviewFormOpenChange}
          />
        )}
      </div>
    </section>
  );
}