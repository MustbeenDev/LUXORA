import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HOME_PRODUCT_TABS } from '../../data/homeContent';
import { useGoToShop } from '../../hooks/useGoToShop';
import { useShop } from '../../hooks/useShop';
import { isOnSale } from '../../utils/catalog';
import Container from '../common/Container';
import ProductCard from '../shop/ProductCard';
import SectionHeading from './SectionHeading';

const ITEMS_PER_TAB = 4;

const pickProducts = (products, tabId) => {
  if (tabId === 'new') {
    return [...products].sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
  }
  if (tabId === 'sale') return products.filter(isOnSale);
  return products.filter((product) => product.inStock).sort((a, b) => a.salesRank - b.salesRank);
};

/** Best Sellers / New Arrivals / On Sale tabs with a row of product cards. */
export default function ProductShowcase() {
  const { products } = useShop();
  const goToShop = useGoToShop();
  const [activeTab, setActiveTab] = useState(HOME_PRODUCT_TABS[0].id);

  const items = useMemo(() => pickProducts(products, activeTab).slice(0, ITEMS_PER_TAB), [products, activeTab]);
  const currentTab = HOME_PRODUCT_TABS.find((tab) => tab.id === activeTab);

  return (
    <section aria-labelledby="showcase-title" className="bg-card py-16 lg:py-24">
      <Container>
        <SectionHeading
          id="showcase-title"
          eyebrow="Our Collection"
          title="Pieces our customers love"
          aside={
            <div role="tablist" aria-label="Product collections" className="flex flex-wrap gap-2">
              {HOME_PRODUCT_TABS.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-10 rounded-full px-5 text-[13px] font-medium ${
                      active ? 'bg-ink text-white' : 'border border-line bg-page text-ink hover:border-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          }
        />

        <div role="tabpanel" aria-label={currentTab.label} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 wide:gap-[18px]">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => goToShop(currentTab.action)}
            className="inline-flex h-12 items-center gap-2 rounded-md border border-ink px-7 text-[14px] font-semibold text-ink hover:bg-ink hover:text-white"
          >
            View all {currentTab.label.toLowerCase()}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </Container>
    </section>
  );
}