
import { useEffect, useMemo, useState } from 'react';
import { Check, Heart, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import { useShop } from '../../hooks/useShop';
import { isOnSale } from '../../utils/catalog';
import { formatPrice } from '../../utils/format';
import { getProductPath } from '../../utils/product';
import ImageWithFallback from '../common/ImageWithFallback';
import OfferCountdown from '../common/OfferCountdown';
import {
  getEffectivePrice,
  getOfferDiscountPercent,
  isOfferActive,
} from '../../utils/offers';

const BADGE_STYLES = {
  new: { label: 'New', className: 'bg-olive text-white' },
  sale: { label: 'Sale', className: 'bg-gold text-white' },
};

const ADDED_FEEDBACK_MS = 1600;

function getSellerProduct(product, seller) {
  return {
    ...product,
    price: Number(seller.price),
    offer: seller.offer,
  };
}

function getSellerPricing(product, seller) {
  const sellerProduct = getSellerProduct(product, seller);
  const activeOffer = isOfferActive(sellerProduct);

  return {
    seller,
    sellerProduct,
    activeOffer,
    effectivePrice: activeOffer
      ? getEffectivePrice(sellerProduct)
      : Number(seller.price),
  };
}

function getBestSeller(product) {
  const sellers = (product.sellers || [])
    .filter(
      (seller) =>
        seller.listingId &&
        Number(seller.stockQuantity) > 0 &&
        Number(seller.price) > 0,
    )
    .map((seller) => getSellerPricing(product, seller))
    .sort((a, b) => a.effectivePrice - b.effectivePrice);

  return sellers[0] || null;
}

function Badge({ type }) {
  const badge = BADGE_STYLES[type];

  if (!badge) return null;

  return (
    <span
      className={`pointer-events-none absolute left-[11px] top-[11px] z-10 inline-flex h-[18px] items-center rounded-full px-[9px] text-[10.5px] font-medium ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

function WishlistButton({ active, onClick, productName }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={
        active
          ? `Remove ${productName} from wishlist`
          : `Add ${productName} to wishlist`
      }
      className="absolute right-[9px] top-[9px] z-10 flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-card/80 hover:text-olive"
    >
      <Heart
        className={`h-[19px] w-[19px] transition-transform duration-300 ${
          active ? 'scale-110 fill-olive text-olive' : ''
        }`}
        strokeWidth={1.6}
      />
    </button>
  );
}

function AddToCartButton({ product, sellerChoice, size = 'sm' }) {
  const { addToCart } = useShop();
  const [added, setAdded] = useState(false);

  const isMarketplaceProduct = Array.isArray(product.sellers);
  const seller = sellerChoice?.seller;

  const stockQuantity = isMarketplaceProduct
    ? Number(seller?.stockQuantity || 0)
    : Number.isInteger(product.stockQuantity)
      ? product.stockQuantity
      : product.inStock
        ? 25
        : 0;

  const isAvailable = isMarketplaceProduct
    ? Boolean(seller?.listingId && stockQuantity > 0)
    : product.inStock !== false && stockQuantity > 0;

  useEffect(() => {
    if (!added) return undefined;

    const timer = setTimeout(
      () => setAdded(false),
      ADDED_FEEDBACK_MS,
    );

    return () => clearTimeout(timer);
  }, [added]);

  const handleClick = () => {
    if (!isAvailable) return;

    if (isMarketplaceProduct) {
      addToCart(product.id, 1, undefined, {
        listingId: seller.listingId,
        sellerId: seller.sellerId,
        sellerName: seller.sellerName || seller.seller?.name,
        price: Number(seller.price),
        stockQuantity,
        offer: seller.offer,
      });
    } else {
      addToCart(product.id);
    }

    setAdded(true);
  };

  const sizeClasses =
    size === 'lg'
      ? 'h-9 px-4 text-[12.5px] gap-2'
      : 'h-6 min-w-7 px-2 @[15.5rem]:px-2.5 text-[10px] gap-1.5 wide:text-[9.5px]';

  if (!isAvailable) {
    return (
      <button
        type="button"
        disabled
        className={`inline-flex shrink-0 cursor-not-allowed items-center rounded-[4px] bg-sand font-medium text-muted ${sizeClasses}`}
      >
        Sold Out
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Add ${product.name} to cart`}
      className={`inline-flex shrink-0 items-center justify-center rounded-[4px] font-medium text-white ${sizeClasses} ${
        added ? 'bg-olive' : 'bg-ink hover:bg-olive'
      }`}
    >
      {added ? (
        <Check className="h-3 w-3" strokeWidth={2.6} />
      ) : (
        <ShoppingCart
          className={size === 'lg' ? 'h-4 w-4' : 'h-3 w-3'}
          strokeWidth={2}
        />
      )}

      <span className={size === 'lg' ? '' : 'hidden @[15.5rem]:inline'}>
        {added ? 'Added' : 'Add to Cart'}
      </span>
    </button>
  );
}

function Price({ product, sellerChoice, large = false }) {
  const pricing = sellerChoice;
  const activeOffer = pricing?.activeOffer || false;

  const effective = pricing
    ? pricing.effectivePrice
    : isOfferActive(product)
      ? getEffectivePrice(product)
      : product.price;

  const original = pricing
    ? Number(pricing.seller.price)
    : product.price;

  const oldPrice = !pricing && isOnSale(product)
    ? product.oldPrice
    : null;

  const showOriginal = activeOffer || oldPrice;

  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span
        className={`font-bold text-ink ${
          large
            ? 'text-[18px]'
            : 'text-[13.5px] wide:text-[13px]'
        }`}
      >
        {formatPrice(effective)}
      </span>

      {showOriginal && (
        <span
          className={`text-muted line-through ${
            large ? 'text-[13px]' : 'text-[11px]'
          }`}
        >
          <span className="sr-only">Was </span>
          {formatPrice(activeOffer ? original : oldPrice)}
        </span>
      )}
    </p>
  );
}

export default function ProductCard({
  product,
  layout = 'grid',
}) {
  const { isWishlisted, toggleWishlist } = useShop();

  const wishlisted = isWishlisted(product.id);
  const productPath = getProductPath(product);

  const sellerChoice = useMemo(
    () => getBestSeller(product),
    [product],
  );

  const isMarketplaceProduct = Array.isArray(product.sellers);

  const availableStock = isMarketplaceProduct
    ? Number(sellerChoice?.seller.stockQuantity || 0)
    : Number.isInteger(product.stockQuantity)
      ? product.stockQuantity
      : product.inStock
        ? 25
        : 0;

  const isAvailable = isMarketplaceProduct
    ? Boolean(sellerChoice)
    : product.inStock !== false && availableStock > 0;

  const image = (
    <Link
      to={productPath}
      tabIndex={-1}
      aria-hidden="true"
      className="block h-full w-full"
    >
      <ImageWithFallback
        src={product.image}
        alt={product.name}
        className="h-full w-full"
        imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
      />
    </Link>
  );

  const activeOffer = sellerChoice
    ? sellerChoice.activeOffer
    : isOfferActive(product);

  const offerProduct = sellerChoice?.sellerProduct || product;

  if (layout === 'list') {
    return (
      <article className="group flex flex-col overflow-hidden rounded-md border border-line bg-card transition-[border-color,box-shadow] duration-300 hover:border-muted/40 hover:shadow-[0_10px_28px_-16px_rgba(36,35,31,0.25)] sm:flex-row">
        <div className="relative aspect-[3/2] shrink-0 sm:aspect-auto sm:h-auto sm:w-[38%] sm:max-w-[320px] sm:min-h-[190px]">
          {image}
          <Badge type={product.badge} />
        </div>

        <div className="relative flex flex-1 flex-col p-4 sm:p-5">
          <WishlistButton
            active={wishlisted}
            onClick={() => toggleWishlist(product.id)}
            productName={product.name}
          />

          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-gold">
            {product.subtitle}
          </p>

          <h3 className="mt-1 pr-10 font-serif text-[22px] leading-tight text-ink">
            <Link to={productPath} className="hover:text-olive">
              {product.name}
            </Link>
          </h3>

          <p className="mt-2 max-w-[520px] text-[13px] leading-relaxed text-muted">
            {product.description}
          </p>

          {activeOffer && (
            <div className="mt-3 max-w-[220px]">
              <OfferCountdown
                offer={offerProduct.offer}
                compact
              />
            </div>
          )}

          {isMarketplaceProduct && sellerChoice && (
            <p className="mt-2 text-[11px] text-muted">
              Sold by {sellerChoice.seller.sellerName || 'Marketplace Seller'}
              {product.sellers.length > 1 &&
                ` · ${product.sellers.length} sellers available`}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
            <div>
              <Price
                product={product}
                sellerChoice={sellerChoice}
                large
              />

              <p
                className={`mt-0.5 text-[11.5px] ${
                  isAvailable ? 'text-olive' : 'text-muted'
                }`}
              >
                {isAvailable
                  ? `In stock — ${availableStock} available`
                  : 'Currently out of stock'}
              </p>
            </div>

            <AddToCartButton
              product={product}
              sellerChoice={sellerChoice}
              size="lg"
            />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="@container group flex flex-col overflow-hidden rounded-md border border-line bg-card transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-muted/40 hover:shadow-[0_12px_28px_-18px_rgba(36,35,31,0.35)]">
      <div className="relative aspect-[3/2] wide:aspect-[271/130]">
        {image}

        <Badge type={product.badge} />

        {activeOffer && (
          <span className="pointer-events-none absolute left-[11px] top-[11px] z-20 rounded-full bg-[#8B2F2F] px-[9px] py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white">
            Sale · {getOfferDiscountPercent(offerProduct)}% OFF
          </span>
        )}

        <WishlistButton
          active={wishlisted}
          onClick={() => toggleWishlist(product.id)}
          productName={product.name}
        />
      </div>

      <div className="flex flex-1 flex-col px-[9px] pb-[5px] pt-[9px]">
        <h3 className="truncate text-[12.5px] font-semibold leading-[15px] text-ink wide:text-[12px]">
          <Link to={productPath} className="hover:text-olive">
            {product.name}
          </Link>
        </h3>

        <p className="mt-[2px] truncate text-[11.5px] leading-[15px] text-muted wide:text-[11px]">
          {product.subtitle}
        </p>

        {isMarketplaceProduct && sellerChoice && (
          <p className="mt-1 truncate text-[10.5px] text-muted">
            Sold by {sellerChoice.seller.sellerName || 'Marketplace Seller'}
            {product.sellers.length > 1 &&
              ` · ${product.sellers.length} sellers`}
          </p>
        )}

        {activeOffer && (
          <div className="mt-2">
            <OfferCountdown
              offer={offerProduct.offer}
              compact
            />
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-[5px]">
          <Price
            product={product}
            sellerChoice={sellerChoice}
          />

          <AddToCartButton
            product={product}
            sellerChoice={sellerChoice}
          />
        </div>
      </div>
    </article>
  );
}
