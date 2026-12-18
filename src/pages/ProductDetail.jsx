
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
import { fetchMarketplaceProduct } from '../services/marketplaceService';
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
  const {
    products,
    addToCart,
    setActivePanel,
    isWishlisted,
    toggleWishlist,
  } = useShop();

  const details = useMemo(() => getProductDetails(product), [product]);

  const related = useMemo(
    () => getRelatedProducts(product, products),
    [product, products],
  );

  const recentlyViewed = useRecentlyViewed(product.id, products);
  const reviewData = useReviews(product.id);

  const [finish, setFinish] = useState(
    details.finishes[0]?.value ?? product.color,
  );

  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const [sellerListings, setSellerListings] = useState([]);
  const [selectedListing, setSelectedListing] = useState(null);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState(false);

  const ctaRef = useRef(null);

  // Load marketplace seller offers.
  useEffect(() => {
    let active = true;

    async function loadListings() {
      setListingsLoading(true);
      setListingsError(false);

      try {
        const response = await fetchMarketplaceProduct(product.id);

        // API service may return the response body directly or through Axios.
        const responseData =
          response?.data?.product
            ? response.data
            : response?.product
              ? response
              : response?.data ?? response;

        // Backend marketplaceController returns:
        // { product: { ...product, sellers: [...] } }
        const marketplaceProduct =
          responseData?.product ?? responseData;

        const listings =
          marketplaceProduct?.sellers ??
          marketplaceProduct?.listings ??
          marketplaceProduct?.sellerListings ??
          [];

        if (!Array.isArray(listings)) {
          throw new Error('Invalid marketplace seller listings response.');
        }

        const availableListings = listings.filter((listing) => {
          const stock = Number(listing.stockQuantity ?? 0);

          return (
            Number.isFinite(stock) &&
            stock > 0 &&
            listing.status !== 'inactive' &&
            listing.status !== 'rejected' &&
            listing.status !== 'cancelled'
          );
        });

        if (!active) return;

        setSellerListings(availableListings);
        setSelectedListing(availableListings[0] ?? null);
        setQuantity(1);
      } catch (error) {
        console.error('Marketplace listings error:', error);

        if (active) {
          setSellerListings([]);
          setSelectedListing(null);
          setListingsError(true);
        }
      } finally {
        if (active) {
          setListingsLoading(false);
        }
      }
    }

    loadListings();

    return () => {
      active = false;
    };
  }, [product.id]);

  // Reset quantity when seller changes.
  useEffect(() => {
    setQuantity(1);
  }, [selectedListing]);

  // Added to cart feedback.
  useEffect(() => {
    if (!justAdded) return undefined;

    const timer = setTimeout(
      () => setJustAdded(false),
      ADDED_FEEDBACK_MS,
    );

    return () => clearTimeout(timer);
  }, [justAdded]);

  const handleSelectListing = (listing) => {
    setSelectedListing(listing);
    setQuantity(1);
    setJustAdded(false);
  };

  // Pass the complete selected seller listing to the cart.
  const handleAddToCart = () => {
    if (listingsLoading || listingsError || !selectedListing) {
      return;
    }

    const listingId =
      selectedListing.listingId ??
      selectedListing._id ??
      selectedListing.id;

    const sellerValue =
      selectedListing.sellerId ??
      selectedListing.seller;

    const sellerId =
      typeof sellerValue === 'object'
        ? sellerValue?._id ?? sellerValue?.id
        : sellerValue;

    const sellerName =
      selectedListing.sellerName ??
      selectedListing.seller?.name ??
      selectedListing.seller?.firstName ??
      selectedListing.sellerId?.name ??
      selectedListing.sellerId?.firstName ??
      'LUXORA Seller';

    const listing = {
      listingId,
      sellerId,
      sellerName,
      price: Number(selectedListing.price),
      offer: selectedListing.offer ?? null,
      stockQuantity: Number(selectedListing.stockQuantity ?? 0),
    };

    if (
      !listing.listingId ||
      !Number.isFinite(listing.price) ||
      listing.price < 0 ||
      !listing.sellerId ||
      listing.stockQuantity <= 0
    ) {
      console.error('Invalid seller listing:', selectedListing);
      return;
    }

    const safeQuantity = Math.min(
      Math.max(1, Number(quantity) || 1),
      listing.stockQuantity,
    );

    addToCart(product.id, safeQuantity, finish, listing);

    setJustAdded(true);
    setActivePanel('cart');
  };

  const openReviewForm = () => {
    setActiveTab('reviews');
    setReviewFormOpen(true);

    requestAnimationFrame(() => {
      scrollToSection('product-tabs');
    });
  };

  const wishlisted = isWishlisted(product.id);

  const selectedStock = selectedListing
    ? Number(selectedListing.stockQuantity ?? 0)
    : 0;

  const canAddToCart =
    !listingsLoading &&
    !listingsError &&
    Boolean(selectedListing) &&
    selectedStock > 0;

  return (
    <>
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
            onQuantityChange={(value) => {
              const next = Math.max(
                1,
                Math.min(
                  Number(value) || 1,
                  selectedStock || 1,
                ),
              );

              setQuantity(next);
            }}
            onAddToCart={handleAddToCart}
            justAdded={justAdded}
            wishlisted={wishlisted}
            onToggleWishlist={() => toggleWishlist(product.id)}
            onWriteReview={openReviewForm}
            ctaRef={ctaRef}
            sellerListings={sellerListings}
            selectedListing={selectedListing}
            onSelectListing={handleSelectListing}
            listingsLoading={listingsLoading}
          />

          {listingsError && (
            <p className="text-sm text-red-600 lg:col-span-2">
              Seller offers could not be loaded. Please refresh the page
              and try again.
            </p>
          )}

          {!listingsLoading &&
            !listingsError &&
            sellerListings.length === 0 && (
              <p className="text-sm text-gray-500 lg:col-span-2">
                This product is currently unavailable from marketplace sellers.
              </p>
            )}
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

        <ProductRail
          title="You May Also Like"
          products={related}
          viewAllTo="/#products"
        />

        <ProductRail
          title="Recently Viewed"
          products={recentlyViewed}
        />
      </Container>

      <MobileBuyBar
        product={product}
        ctaRef={ctaRef}
        onAddToCart={handleAddToCart}
        justAdded={justAdded}
        finishLabel={getFinishLabel(finish)}
        disabled={!canAddToCart}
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

  return <ProductView key={product.id} product={product} />;
}
