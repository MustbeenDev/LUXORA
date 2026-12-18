
import { Heart, Minus, Plus, Trash2, X } from 'lucide-react';
import { Link } from 'react-router';
import { MAX_QUANTITY_PER_ITEM } from '../../data/coupons';
import { useShop } from '../../hooks/useShop';
import { formatPrice } from '../../utils/format';
import { getProductPath } from '../../utils/product';
import ImageWithFallback from '../common/ImageWithFallback';
import { getEffectivePrice, isOfferActive } from '../../utils/offers';

function QuantityStepper({ value, onChange, productName, max = MAX_QUANTITY_PER_ITEM }) {
  const buttonClasses =
    'flex h-full w-8 items-center justify-center text-ink hover:text-olive disabled:cursor-not-allowed disabled:text-muted/40';

  return (
    <div
      className="inline-flex h-9 items-center rounded-md border border-line bg-card"
      role="group"
      aria-label={`Quantity for ${productName}`}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Decrease quantity"
        className={buttonClasses}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>

      <span className="w-8 text-center text-[13px] font-semibold text-ink" aria-live="polite">
        {value}
      </span>

      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={buttonClasses}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function CartItem({ item }) {
  const { updateQuantity, removeFromCart, isWishlisted, toggleWishlist } = useShop();

  const {
    key,
    product,
    quantity,
    finishLabel,
    sellerId,
    sellerName,
    listingId,
    listingPrice,
    listingOffer,
    stockQuantity: listingStock,
    unitPrice: cartUnitPrice,
    lineTotal: cartLineTotal,
  } = item;

  const productPath = getProductPath(product);
  const isMarketplaceItem = Boolean(listingId);

  const pricingProduct = isMarketplaceItem
    ? { ...product, price: Number(listingPrice ?? cartUnitPrice ?? product.price), offer: listingOffer }
    : product;

  const effectivePrice = isMarketplaceItem
    ? Number(cartUnitPrice ?? getEffectivePrice(pricingProduct))
    : getEffectivePrice(product);

  const activeOffer = isMarketplaceItem
    ? isOfferActive(pricingProduct)
    : isOfferActive(product);

  const originalPrice = Number(
    isMarketplaceItem ? listingPrice ?? product.price : product.price
  );

  const lineTotal = Number(cartLineTotal ?? effectivePrice * quantity);

  const moveToWishlist = () => {
    if (!isWishlisted(product.id)) toggleWishlist(product.id);
    removeFromCart(key);
  };

  const unitPrice = (
    <>
      <span className="font-semibold text-ink">
        {formatPrice(effectivePrice)}
      </span>

      {(activeOffer || (!isMarketplaceItem && product.oldPrice)) && (
        <span className="ml-2 text-[12px] text-muted line-through md:ml-0 md:block">
          {formatPrice(
            activeOffer
              ? originalPrice
              : product.oldPrice
          )}
        </span>
      )}
    </>
  );

  const stockQuantity = isMarketplaceItem
    ? Math.max(0, Number(listingStock ?? 0))
    : Number.isInteger(product.stockQuantity)
      ? product.stockQuantity
      : product.inStock
        ? MAX_QUANTITY_PER_ITEM
        : 0;

  const quantityMax = Math.min(MAX_QUANTITY_PER_ITEM, stockQuantity);

  return (
    <li className="flex gap-4 border-b border-line py-5 md:grid md:grid-cols-[minmax(0,1fr)_100px_120px_100px_28px] md:items-center md:gap-5">
      <div className="flex min-w-0 flex-1 gap-4">
        <Link to={productPath} className="shrink-0" tabIndex={-1} aria-hidden="true">
          <ImageWithFallback
            src={product.image}
            alt={product.name}
            showLabel={false}
            className="h-[76px] w-[100px] rounded-md border border-line sm:h-[90px] sm:w-[120px]"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <Link
            to={productPath}
            className="text-[14px] font-semibold leading-snug text-ink hover:text-olive"
          >
            {product.name}
          </Link>

          <p className="mt-0.5 text-[12px] text-muted">
            {product.subtitle}
          </p>

          {isMarketplaceItem && (
            <p className="mt-1 text-[12px] text-muted">
              Sold by:{' '}
              <span className="font-semibold text-ink">
                {sellerName || 'Marketplace Seller'}
              </span>
            </p>
          )}

          <p className="mt-0.5 text-[12px] text-muted">
            Finish: <span className="text-ink">{finishLabel}</span>
          </p>

          {isMarketplaceItem && (
            <p className="mt-1 text-[11px] text-muted">
              Seller stock: {stockQuantity} available
            </p>
          )}

          <p className="mt-1.5 text-[13px] md:hidden">
            {unitPrice}
          </p>

          <div className="mt-3 flex items-center justify-between gap-3 md:hidden">
            <QuantityStepper
              value={quantity}
              onChange={(next) => updateQuantity(key, next)}
              productName={product.name}
              max={quantityMax}
            />

            <span className="text-[14px] font-bold text-ink">
              {formatPrice(lineTotal)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
            <button
              type="button"
              onClick={moveToWishlist}
              className="inline-flex items-center gap-1.5 text-muted hover:text-olive"
            >
              <Heart className="h-3.5 w-3.5" strokeWidth={1.8} />
              Move to wishlist
            </button>

            <button
              type="button"
              onClick={() => removeFromCart(key)}
              className="inline-flex items-center gap-1.5 text-muted hover:text-ink md:hidden"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
              Remove
            </button>
          </div>
        </div>
      </div>

      <p className="hidden text-[13.5px] md:block">
        {unitPrice}
      </p>

      <div className="hidden md:block">
        <QuantityStepper
          value={quantity}
          onChange={(next) => updateQuantity(key, next)}
          productName={product.name}
          max={quantityMax}
        />
      </div>

      <p className="hidden text-right text-[14px] font-bold text-ink md:block">
        {formatPrice(lineTotal)}
      </p>

      <button
        type="button"
        onClick={() => removeFromCart(key)}
        aria-label={`Remove ${product.name} from cart`}
        className="hidden h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink md:flex"
      >
        <X className="h-4 w-4" />
      </button>
    </li>
  );
}
