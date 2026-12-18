
import {
  Check,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Wrench,
  Store,
} from 'lucide-react';

import { FREE_SHIPPING_THRESHOLD, RETURN_DAYS } from '../../data/productDetails';
import { isOnSale } from '../../utils/catalog';
import { formatPrice, formatWholePrice } from '../../utils/format';
import { getCategoryLabel, getMaterialLabels } from '../../utils/product';
import FinishSelector from './FinishSelector';
import QuantitySelector from './QuantitySelector';
import ShareButtons from './ShareButtons';
import { StarDisplay } from './StarRating';
import OfferCountdown from '../common/OfferCountdown';
import {
  getEffectivePrice,
  getOfferDiscountPercent,
  getOfferStatus,
  isOfferActive,
} from '../../utils/offers';

function Perk({ icon: Icon, title, children }) {
  return (
    <li className="flex gap-3 px-4 py-3">
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0 text-olive" strokeWidth={1.7} />
      <div>
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}

function getListingId(listing) {
  return listing?.listingId ?? listing?._id ?? listing?.id;
}

function getSellerName(listing) {
  return (
    listing?.sellerName ||
    listing?.seller?.name ||
    listing?.seller?.firstName ||
    listing?.sellerId?.name ||
    listing?.sellerId?.firstName ||
    'LUXORA Seller'
  );
}

function getSellerId(listing) {
  const seller = listing?.sellerId ?? listing?.seller;
  return typeof seller === 'object' ? seller?._id ?? seller?.id : seller;
}

export default function ProductInfo({
  product,
  details,
  reviewSummary,
  finish,
  onFinishChange,
  quantity,
  onQuantityChange,
  onAddToCart,
  justAdded,
  wishlisted,
  onToggleWishlist,
  onWriteReview,
  ctaRef,

  // Marketplace seller props
  sellerListings = [],
  selectedListing = null,
  onSelectListing,
  listingsLoading = false,
}) {
  const hasSellerListings = sellerListings.length > 0;
  const marketplaceMode = hasSellerListings || listingsLoading;

  const selectedOfferProduct = selectedListing
    ? {
        ...selectedListing,
        price: Number(selectedListing.price ?? 0),
      }
    : product;

  const activeOffer = selectedListing
    ? isOfferActive(selectedOfferProduct)
    : isOfferActive(product);

  const offerStatus = selectedListing
    ? getOfferStatus(selectedListing.offer)
    : getOfferStatus(product.offer);

  const effectivePrice = selectedListing
    ? getEffectivePrice(selectedOfferProduct)
    : getEffectivePrice(product);

  const originalPrice = selectedListing
    ? Number(selectedListing.price ?? 0)
    : Number(product.price ?? 0);

  const onSale = !selectedListing && isOnSale(product);

  const savingsPercent = activeOffer
    ? getOfferDiscountPercent(selectedOfferProduct)
    : onSale && product.oldPrice
      ? Math.round((1 - product.price / product.oldPrice) * 100)
      : 0;

  const materials = getMaterialLabels(product);

  const stockQuantity = selectedListing
    ? Math.max(0, Number(selectedListing.stockQuantity ?? 0))
    : Number.isInteger(product.stockQuantity)
      ? product.stockQuantity
      : product.inStock
        ? 25
        : 0;

  const isAvailable = selectedListing
    ? stockQuantity > 0
    : product.inStock !== false && stockQuantity > 0;

  const sellerSelectionRequired = hasSellerListings && !selectedListing;
  const canAddToCart =
    isAvailable &&
    !listingsLoading &&
    !sellerSelectionRequired;

  const offer = selectedListing?.offer ?? product.offer;

  return (
    <div className="flex flex-col">
      <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-gold">
        {product.subtitle}
      </p>

      <h1 className="mt-2 font-serif text-[30px] leading-[1.1] text-ink sm:text-[36px] xl:text-[40px]">
        {product.name}
      </h1>

      {/* Rating */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        <StarDisplay value={reviewSummary.average} />

        <span className="min-w-[90px] text-muted">
          {!reviewSummary.loading &&
            (reviewSummary.count
              ? `${reviewSummary.average.toFixed(1)} · ${reviewSummary.count} review${reviewSummary.count > 1 ? 's' : ''}`
              : 'No reviews yet')}
        </span>

        <button
          type="button"
          onClick={onWriteReview}
          className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
        >
          Write a review
        </button>
      </div>

      {/* Marketplace sellers */}
      {marketplaceMode && (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                <Store className="h-4 w-4 text-olive" />
                Available Sellers
              </h2>
              <p className="mt-1 text-[12px] text-muted">
                Choose a seller for this product.
              </p>
            </div>

            {!listingsLoading && (
              <span className="rounded-full bg-sand px-3 py-1 text-[11px] font-medium text-muted">
                {sellerListings.length} {sellerListings.length === 1 ? 'seller' : 'sellers'}
              </span>
            )}
          </div>

          {listingsLoading ? (
            <div className="rounded-md border border-line bg-card p-4 text-[13px] text-muted">
              Loading available sellers...
            </div>
          ) : sellerListings.length === 0 ? (
            <div className="rounded-md border border-line bg-card p-4 text-[13px] text-muted">
              No seller offers are currently available for this product.
            </div>
          ) : (
            <div className="space-y-2">
              {sellerListings.map((listing) => {
                const listingId = getListingId(listing);
                const isSelected =
                  getListingId(selectedListing) === listingId;

                const listingStock = Number(listing.stockQuantity ?? 0);
                const listingAvailable = listingStock > 0;

                const listingPrice = Number(listing.price ?? 0);
                const listingOfferActive = isOfferActive({
                  ...listing,
                  price: listingPrice,
                });

                const listingEffectivePrice = listingOfferActive
                  ? getEffectivePrice({
                      ...listing,
                      price: listingPrice,
                    })
                  : listingPrice;

                return (
                  <button
                    key={listingId ?? getSellerId(listing)}
                    type="button"
                    disabled={!listingAvailable}
                    onClick={() => onSelectListing?.(listing)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center justify-between gap-3 rounded-md border p-3 text-left transition ${
                      isSelected
                        ? 'border-olive bg-olive/5 ring-1 ring-olive'
                        : 'border-line bg-card hover:border-olive/60'
                    } ${
                      !listingAvailable
                        ? 'cursor-not-allowed opacity-50'
                        : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand text-ink">
                        <Store className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-ink">
                          {getSellerName(listing)}
                        </p>

                        <p className="mt-1 text-[11px] text-muted">
                          {listingAvailable
                            ? `${listingStock} available`
                            : 'Out of stock'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="text-right">
                        <p className="text-[14px] font-bold text-ink">
                          {formatPrice(listingEffectivePrice)}
                        </p>

                        {listingOfferActive && (
                          <p className="text-[11px] text-muted line-through">
                            {formatPrice(listingPrice)}
                          </p>
                        )}
                      </div>

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-olive bg-olive text-white'
                            : 'border-line text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Selected seller and price */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <span className="text-[26px] font-bold leading-none text-ink">
          {formatPrice(
            activeOffer ? effectivePrice : selectedListing ? originalPrice : product.price
          )}
        </span>

        {(activeOffer || onSale) && (
          <>
            <span className="text-[16px] text-muted line-through">
              <span className="sr-only">Was </span>
              {formatPrice(
                selectedListing
                  ? originalPrice
                  : activeOffer
                    ? product.price
                    : product.oldPrice
              )}
            </span>

            <span className="inline-flex h-6 items-center rounded-full bg-gold px-2.5 text-[11.5px] font-semibold text-white">
              Save {savingsPercent}%
            </span>
          </>
        )}

        {activeOffer && (
          <div className="flex items-center gap-2">
            <OfferCountdown className="text-olive" offer={offer} />
          </div>
        )}
      </div>

      {selectedListing && (
        <p className="mt-2 text-[12px] text-muted">
          Sold by <span className="font-semibold text-ink">{getSellerName(selectedListing)}</span>
        </p>
      )}

      <p className="mt-2 text-[12px] text-muted">
        Free delivery on orders over {formatWholePrice(FREE_SHIPPING_THRESHOLD)}.
      </p>

      <hr className="my-6 border-line" />

      <p className="text-[14px] leading-relaxed text-muted">
        {product.description}
      </p>

      <div className="mt-6">
        <FinishSelector
          options={details.finishes}
          value={finish}
          onChange={onFinishChange}
        />
      </div>

      {/* Quantity + Add to cart + Wishlist */}
      <div ref={ctaRef} className="mt-6 flex gap-3">
        <QuantitySelector
          value={quantity}
          onChange={onQuantityChange}
          max={stockQuantity}
          disabled={!canAddToCart}
        />

        {canAddToCart ? (
          <button
            type="button"
            onClick={onAddToCart}
            className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-md text-[13.5px] font-semibold text-white ${
              justAdded ? 'bg-olive' : 'bg-ink hover:bg-olive'
            }`}
          >
            {justAdded ? (
              <Check className="h-4 w-4" strokeWidth={2.6} />
            ) : (
              <ShoppingCart className="h-4 w-4" strokeWidth={2} />
            )}
            {justAdded ? 'Added to Cart' : 'Add to Cart'}
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="flex h-12 flex-1 cursor-not-allowed items-center justify-center rounded-md bg-sand text-[13.5px] font-semibold text-muted"
          >
            {listingsLoading
              ? 'Loading Sellers'
              : sellerSelectionRequired
                ? 'Select a Seller'
                : 'Sold Out'}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleWishlist}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md border ${
            wishlisted
              ? 'border-olive bg-olive/10 text-olive'
              : 'border-line bg-card text-ink hover:border-ink'
          }`}
        >
          <Heart
            className={`h-5 w-5 ${wishlisted ? 'fill-olive' : ''}`}
            strokeWidth={1.7}
          />
        </button>
      </div>

      <p className="mt-3 flex items-center gap-2 text-[12.5px]">
        <span
          className={`h-2 w-2 rounded-full ${
            isAvailable ? 'bg-olive' : 'bg-muted/50'
          }`}
          aria-hidden="true"
        />

        <span className={isAvailable ? 'text-olive' : 'text-muted'}>
          {isAvailable
            ? `In stock — ${stockQuantity} available`
            : 'Currently out of stock'}
        </span>
      </p>

      {/* Delivery, assembly, returns, warranty */}
      <ul className="mt-6 divide-y divide-line rounded-md border border-line bg-card">
        <Perk icon={Truck} title="Estimated delivery">
          {details.deliveryWindow} · Free on orders over {formatWholePrice(FREE_SHIPPING_THRESHOLD)}
        </Perk>

        <Perk icon={Wrench} title="Assembly">
          {details.assembly}
        </Perk>

        <Perk icon={RotateCcw} title={`${RETURN_DAYS}-day easy returns`}>
          Not quite right? Return it within {RETURN_DAYS} days of delivery.
        </Perk>

        <Perk icon={ShieldCheck} title={`${details.warrantyYears}-year warranty`}>
          Covers manufacturing defects in materials and workmanship.
        </Perk>
      </ul>

      {/* Meta */}
      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[12.5px]">
        <dt className="text-muted">SKU:</dt>
        <dd className="text-ink">{details.sku}</dd>

        <dt className="text-muted">Category:</dt>
        <dd className="text-ink">{getCategoryLabel(product.category)}</dd>

        <dt className="text-muted">Material:</dt>
        <dd className="text-ink">
          {materials.length ? materials.join(', ') : product.subtitle}
        </dd>
      </dl>

      <div className="mt-6 border-t border-line pt-5">
        <ShareButtons title={product.name} />
      </div>

      {activeOffer && (
        <div className="mt-4 rounded-md border border-line bg-[#F7F4EE] p-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#8B2F2F]">
            {offer?.title || 'Limited-Time Offer'}
          </p>

          {offer?.description && (
            <p className="mt-1 text-[12.5px] text-muted">
              {offer.description}
            </p>
          )}

          <p className="mt-2 text-[12.5px] text-ink">
            Limited-time offer — shop before it ends.
          </p>

          <div className="mt-3">
            <OfferCountdown offer={offer} />
          </div>
        </div>
      )}

      {!selectedListing && offerStatus === 'upcoming' && (
        <div className="mt-4 rounded-md border border-gold/30 bg-gold/10 p-4">
          <p className="text-[12.5px] font-medium text-ink">
            Starts {new Date(product.offer.startAt).toLocaleString()}
          </p>
          <OfferCountdown offer={product.offer} />
        </div>
      )}
    </div>
  );
}
