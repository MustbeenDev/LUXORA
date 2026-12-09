import { Heart, ShoppingCart, X } from 'lucide-react';
import { Link } from 'react-router';
import { useShop } from '../../hooks/useShop';
import { formatPrice } from '../../utils/format';
import HeaderPanel from './HeaderPanel';
import ImageWithFallback from './ImageWithFallback';

export default function WishlistPanel({ onClose }) {
  const { wishlistItems, wishlistCount, toggleWishlist, addToCart } = useShop();

  return (
    <HeaderPanel
      title="Wishlist"
      count={wishlistCount}
      onClose={onClose}
      footer={
        wishlistItems.length ? (
          <Link
            to="/wishlist"
            onClick={onClose}
            className="flex h-9 items-center justify-center rounded-md border border-ink text-[12px] font-semibold text-ink hover:bg-ink hover:text-white"
          >
            View Wishlist
          </Link>
        ) : null
      }
    >
      {wishlistItems.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <Heart className="mb-3 h-8 w-8 text-line" strokeWidth={1.5} />
          <p className="text-[13px] font-medium text-ink">No saved items yet</p>
          <p className="mt-1 text-[12px] text-muted">Tap the heart on any product to save it.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {wishlistItems.map((product) => (
            <li key={product.id} className="flex items-center gap-3 px-4 py-3">
              <ImageWithFallback
                src={product.image}
                alt={product.name}
                showLabel={false}
                className="h-14 w-16 shrink-0 rounded-md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-ink">{product.name}</p>
                <p className="text-[12px] font-semibold text-ink">{formatPrice(product.price)}</p>
                <button
                  type="button"
                  disabled={!product.inStock}
                  onClick={() => addToCart(product.id)}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-olive hover:text-ink disabled:cursor-not-allowed disabled:text-muted"
                >
                  <ShoppingCart className="h-3 w-3" />
                  {product.inStock ? 'Add to Cart' : 'Sold Out'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={`Remove ${product.name} from wishlist`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-page hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </HeaderPanel>
  );
}