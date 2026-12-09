import { useEffect, useState } from 'react';
import { Check, Heart, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import { useShop } from '../../hooks/useShop';
import { isOnSale } from '../../utils/catalog';
import { formatPrice } from '../../utils/format';
import { getProductPath } from '../../utils/product';
import ImageWithFallback from '../common/ImageWithFallback';
import OfferCountdown from '../common/OfferCountdown';
import { getEffectivePrice, getOfferDiscountPercent, isOfferActive } from '../../utils/offers';

const BADGE_STYLES = {
  new: { label: 'New', className: 'bg-olive text-white' },
  sale: { label: 'Sale', className: 'bg-gold text-white' },
};

const ADDED_FEEDBACK_MS = 1600;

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
      aria-label={active ? `Remove ${productName} from wishlist` : `Add ${productName} to wishlist`}
      className="absolute right-[9px] top-[9px] z-10 flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-card/80 hover:text-olive"
    >
      <Heart
        className={`h-[19px] w-[19px] transition-transform duration-300 ${active ? 'scale-110 fill-olive text-olive' : ''}`}
        strokeWidth={1.6}
      />
    </button>
  );
}

function AddToCartButton({ product, size = 'sm' }) {
  const { addToCart } = useShop();
  const [added, setAdded] = useState(false);
  const stockQuantity = Number.isInteger(product.stockQuantity)
    ? product.stockQuantity
    : (product.inStock ? 25 : 0);
  const isAvailable = product.inStock !== false && stockQuantity > 0;

  useEffect(() => {
    if (!added) return undefined;
    const timer = setTimeout(() => setAdded(false), ADDED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [added]);

  const handleClick = () => {
    if (!isAvailable) return;
    addToCart(product.id);
    setAdded(true);
  };

  const sizeClasses =
    size === 'lg'
      ? 'h-9 px-4 text-[12.5px] gap-2'
      : 'h-6 min-w-7 px-2 @[15.5rem]:px-2.5 text-[10px] gap-1.5 wide:text-[9.5px]';

  if (!product.inStock || stockQuantity <= 0) {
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
        <ShoppingCart className={size === 'lg' ? 'h-4 w-4' : 'h-3 w-3'} strokeWidth={2} />
      )}
      {/* Label hides in very narrow cards (container query) — the icon + aria-label remain */}
      <span className={size === 'lg' ? '' : 'hidden @[15.5rem]:inline'}>
        {added ? 'Added' : 'Add to Cart'}
      </span>
    </button>
  );
}

function Price({ product, large = false }) {
  const activeOffer = isOfferActive(product);
  const effective = activeOffer ? getEffectivePrice(product) : product.price;
  const original = activeOffer ? product.price : (isOnSale(product) ? product.oldPrice : null);
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold text-ink ${large ? 'text-[18px]' : 'text-[13.5px] wide:text-[13px]'}`}>
        {formatPrice(effective)}
      </span>
      {(activeOffer || isOnSale(product)) && (
        <span className={`text-muted line-through ${large ? 'text-[13px]' : 'text-[11px]'}`}>
          <span className="sr-only">Was </span>
          {formatPrice(activeOffer ? product.price : original)}
        </span>
      )}
    </p>
  );
}

/**
 * @param {'grid' | 'list'} layout
 */
export default function ProductCard({ product, layout = 'grid' }) {
  const { isWishlisted, toggleWishlist } = useShop();
  const wishlisted = isWishlisted(product.id);

  const productPath = getProductPath(product);

  // The whole image links to the product page (tabIndex -1: the name link is the keyboard stop).
  const image = (
    <Link to={productPath} tabIndex={-1} aria-hidden="true" className="block h-full w-full">
      <ImageWithFallback
        src={product.image} // 👈 set in src/data/products.js
        alt={product.name}
        className="h-full w-full"
        imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
      />
    </Link>
  );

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
          {isOfferActive(product) && (
            <div className="mt-3 max-w-[220px]"><OfferCountdown offer={product.offer} compact /></div>
          )}
          <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
            <div>
              <Price product={product} large />
              <p className={`mt-0.5 text-[11.5px] ${product.inStock !== false && (Number.isInteger(product.stockQuantity) ? product.stockQuantity : 25) > 0 ? 'text-olive' : 'text-muted'}`}>
                {product.inStock !== false && (Number.isInteger(product.stockQuantity) ? product.stockQuantity : 25) > 0
                  ? `In stock — ${Number.isInteger(product.stockQuantity) ? product.stockQuantity : 25} available`
                  : 'Currently out of stock'}
              </p>
            </div>
            <AddToCartButton product={product} size="lg" />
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
        {isOfferActive(product) && (
          <span className="pointer-events-none absolute left-[11px] top-[11px] z-20 rounded-full bg-[#8B2F2F] px-[9px] py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white">
            Sale · {getOfferDiscountPercent(product)}% OFF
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
        {isOfferActive(product) && (
          <div className="mt-2">
            <OfferCountdown offer={product.offer} compact />
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-[1px]">
          <Price product={product} />
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  );
}