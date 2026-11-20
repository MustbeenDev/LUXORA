import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import Container from '../componentscopy/common/Container';
import MobileBuyBar from '../componentscopy/product/MobileBuyBar';
import ProductBreadcrumb from '../componentscopy/product/ProductBreadcrumb';
import ProductGallery from '../componentscopy/product/ProductGallery';
import ProductInfo from '../componentscopy/product/ProductInfo';
import ProductRail from '../componentscopy/product/ProductRail';
import ProductTabs from '../componentscopy/product/ProductTabs';
import { BRAND } from '../data/siteConfig';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { useReviews } from '../hooks/useReviews';
import { useShop } from '../hooks/useShop';
import {
  getFinishLabel,
  getProductBySlug,
  getProductDetails,
  getRelatedProducts,
} from '../utils/product';
import { scrollToSection } from '../utils/scroll';
import NotFound from './NotFound';

const ADDED_FEEDBACK_MS = 1800;

function ProductView({ product }) {
  const { products, addToCart, setActivePanel, isWishlisted, toggleWishlist } = useShop();
  const details = useMemo(() => getProductDetails(product), [product]);
  const related = useMemo(() => getRelatedProducts(product, products), [product, products]);
  const recentlyViewed = useRecentlyViewed(product.id, products);
  const reviewData = useReviews(product.id);

  const [finish, setFinish] = useState(details.finishes[0]?.value ?? product.color);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const ctaRef = useRef(null);

  useEffect(() => {
    if (!justAdded) return undefined;
    const timer = setTimeout(() => setJustAdded(false), ADDED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [justAdded]);

  const handleAddToCart = () => {
    addToCart(product.id, quantity, finish);
    setJustAdded(true);
    setActivePanel('cart'); // opens the mini cart in the navbar
  };

  const openReviewForm = () => {
    setActiveTab('reviews');
    setReviewFormOpen(true);
    requestAnimationFrame(() => scrollToSection('product-tabs'));
  };

  const wishlisted = isWishlisted(product.id);

  return (
    <>
      {/* React 19 moves these into <head> */}
      <title>{`${product.name} | ${BRAND.name}`}</title>
      <meta name="description" content={product.description} />

      <Container className="pb-16 lg:pb-20">
        <ProductBreadcrumb product={product} />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          <ProductGallery
            images={details.gallery}
            name={product.name}
            badge={product.badge}
            wishlisted={wishlisted}
            onToggleWishlist={() => toggleWishlist(product.id)}
          />
          <ProductInfo
            product={product}
            details={details}
            reviewSummary={reviewData}
            finish={finish}
            onFinishChange={setFinish}
            quantity={quantity}
            onQuantityChange={setQuantity}
            onAddToCart={handleAddToCart}
            justAdded={justAdded}
            wishlisted={wishlisted}
            onToggleWishlist={() => toggleWishlist(product.id)}
            onWriteReview={openReviewForm}
            ctaRef={ctaRef}
          />
        </div>

        <ProductTabs
          product={product}
          details={details}
          reviewData={reviewData}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          reviewFormOpen={reviewFormOpen}
          onReviewFormOpenChange={setReviewFormOpen}
        />

        <ProductRail title="You May Also Like" products={related} viewAllTo="/#products" />
        <ProductRail title="Recently Viewed" products={recentlyViewed} />
      </Container>

      <MobileBuyBar
        product={product}
        ctaRef={ctaRef}
        onAddToCart={handleAddToCart}
        justAdded={justAdded}
        finishLabel={getFinishLabel(finish)}
      />
    </>
  );
}

/** Route: /product/:slug */
export default function ProductDetail() {
  const { slug } = useParams();
  const { products } = useShop();
  const product = getProductBySlug(products, slug);

  if (!product) {
    return (
      <NotFound
        title="Product not found"
        message="This product may have been removed or the link is incorrect. Browse the collection to find something similar."
      />
    );
  }

  // `key` resets selections (finish, quantity, tab, gallery) when moving between products.
  return <ProductView key={product.id} product={product} />;
}