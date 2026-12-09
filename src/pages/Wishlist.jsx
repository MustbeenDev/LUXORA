import { useState } from 'react';
import { ArrowLeft, ChevronRight, Heart, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import Container from '../componentscopy/common/Container';
import ProductCard from '../componentscopy/shop/ProductCard';
import { BRAND } from '../data/siteConfig';
import { useShop } from '../hooks/useShop';

function WishlistContent({ headingLevel: Heading }) {
  const { wishlistItems, addToCart, setActivePanel } = useShop();
  const [addedAll, setAddedAll] = useState(false);
  const inStock = wishlistItems.filter((product) => product.inStock);

  const addAllToCart = () => {
    inStock.forEach((product) => addToCart(product.id));
    setAddedAll(true);
    setActivePanel('cart');
  };

  if (!wishlistItems.length) {
    return (
      <div className="flex flex-col items-center rounded-md border border-dashed border-line bg-card/60 px-6 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
          <Heart className="h-7 w-7 text-ink" strokeWidth={1.5} />
        </span>
        <Heading className="mt-5 font-serif text-[28px] text-ink">Your wishlist is empty</Heading>
        <p className="mt-2 max-w-sm text-[14px] text-muted">
          Tap the heart on any product to save it here for later.
        </p>
        <Link
          to="/#products"
          className="mt-7 inline-flex h-11 items-center gap-2 rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-muted">
          {wishlistItems.length} saved item{wishlistItems.length === 1 ? '' : 's'}
        </p>
        {inStock.length > 0 && (
          <button
            type="button"
            onClick={addAllToCart}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-[13px] font-semibold text-white hover:bg-olive"
          >
            <ShoppingCart className="h-4 w-4" />
            {addedAll ? 'Added to cart' : `Add all to cart (${inStock.length})`}
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {wishlistItems.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </>
  );
}

/**
 * Route: /wishlist (full page) and /account/wishlist (inside My Account, `embedded`).
 */
export default function Wishlist({ embedded = false }) {
  if (embedded) {
    return (
      <section>
        <title>{`My Wishlist | ${BRAND.name}`}</title>
        <h2 className="mb-5 font-serif text-[28px] leading-none text-ink">My Wishlist</h2>
        <WishlistContent headingLevel="h3" />
      </section>
    );
  }

  return (
    <Container className="pb-16 lg:pb-20">
      <title>{`Wishlist | ${BRAND.name}`}</title>
      <nav aria-label="Breadcrumb" className="py-4 lg:py-5">
        <ol className="flex items-center gap-2 text-[12px] text-muted">
          <li>
            <Link to="/" className="hover:text-ink">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3 w-3 text-muted/60" aria-hidden="true" />
          <li aria-current="page" className="font-medium text-ink">
            Wishlist
          </li>
        </ol>
      </nav>
      <h1 className="mb-6 font-serif text-[34px] leading-none text-ink sm:text-[40px] lg:mb-8">My Wishlist</h1>
      <WishlistContent headingLevel="h2" />
    </Container>
  );
}
