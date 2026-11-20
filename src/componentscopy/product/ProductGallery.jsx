import { useState } from 'react';
import { Heart } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';

export default function ProductGallery({ images = [], name, badge, wishlisted, onToggleWishlist }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const safeActiveIndex = activeIndex < images.length ? activeIndex : 0;
  const activeImage = images[safeActiveIndex] ?? images[0];

  return (
    <div className="grid gap-3 sm:grid-cols-[72px_minmax(0,1fr)]">
      {images.length > 1 && (
        <div className="order-2 flex gap-2 sm:order-1 sm:flex-col" aria-label="Product images">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View image ${index + 1}`}
              aria-current={activeIndex === index}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-md border sm:h-[72px] sm:w-[72px] ${
                activeIndex === index ? 'border-ink' : 'border-line hover:border-muted'
              }`}
            >
              <ImageWithFallback src={image} alt="" loading="eager" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}

      <div className="relative order-1 aspect-[4/3] overflow-hidden rounded-md bg-sand sm:order-2 sm:aspect-[5/4]">
        {badge && (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-olive px-3 py-1 text-[11px] font-semibold text-white">
            {badge === 'sale' ? 'Sale' : 'New'}
          </span>
        )}
        <button
          type="button"
          onClick={onToggleWishlist}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-card text-ink shadow-sm hover:text-olive"
        >
          <Heart className={`h-5 w-5 ${wishlisted ? 'fill-olive text-olive' : ''}`} strokeWidth={1.7} />
        </button>
        <ImageWithFallback
          src={activeImage}
          alt={name}
          loading="eager"
          className="h-full w-full"
          imgClassName="object-contain"
        />
      </div>
    </div>
  );
}
