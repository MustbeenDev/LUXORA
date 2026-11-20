import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router';
import CartItem from '../componentscopy/cart/CartItem';
import FreeShippingProgress from '../componentscopy/cart/FreeShippingProgress';
import OrderSummary from '../componentscopy/cart/OrderSummary';
import Container from '../componentscopy/common/Container';
import ProductRail from '../componentscopy/product/ProductRail';
import { BRAND } from '../data/siteConfig';
import { useShop } from '../hooks/useShop';

function EmptyCart() {
  return (
    <div className="flex flex-col items-center rounded-md border border-dashed border-line bg-card/60 px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
        <ShoppingBag className="h-7 w-7 text-ink" strokeWidth={1.5} />
      </span>
      <h2 className="mt-5 font-serif text-[28px] text-ink">Your cart is empty</h2>
      <p className="mt-2 max-w-sm text-[14px] text-muted">
        Looks like you haven’t added anything yet. Explore the collection and find something you love.
      </p>
      <Link
        to="/#products"
        className="mt-7 inline-flex h-11 items-center gap-2 rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive"
      >
        <ArrowLeft className="h-4 w-4" />
        Continue Shopping
      </Link>
    </div>
  );
}

/** Route: /cart */
export default function Cart() {
  const { cartItems, cartTotals, removeFromCart, products } = useShop();
  const [confirmClear, setConfirmClear] = useState(false);

  // Best sellers that are not already in the cart.
  const recommendations = useMemo(() => {
    const inCart = new Set(cartItems.map((item) => item.id));
    return [...products]
      .filter((product) => !inCart.has(product.id) && product.inStock)
      .sort((a, b) => a.salesRank - b.salesRank)
      .slice(0, 4);
  }, [cartItems, products]);

  const clearCart = () => {
    cartItems.forEach((item) => removeFromCart(item.key));
    setConfirmClear(false);
  };

  const isEmpty = cartItems.length === 0;

  return (
    <Container className="pb-16 lg:pb-20">
      <title>{`Your Cart | ${BRAND.name}`}</title>

      <nav aria-label="Breadcrumb" className="py-4 lg:py-5">
        <ol className="flex items-center gap-2 text-[12px] text-muted">
          <li>
            <Link to="/" className="hover:text-ink">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3 w-3 text-muted/60" aria-hidden="true" />
          <li aria-current="page" className="font-medium text-ink">
            Cart
          </li>
        </ol>
      </nav>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 lg:mb-8">
        <h1 className="font-serif text-[34px] leading-none text-ink sm:text-[40px]">
          Your Cart
          {!isEmpty && (
            <span className="ml-3 align-middle font-sans text-[14px] text-muted">
              ({cartTotals.itemCount} item{cartTotals.itemCount === 1 ? '' : 's'})
            </span>
          )}
        </h1>
      </div>

      {isEmpty ? (
        <EmptyCart />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10 xl:gap-14">
          <section aria-label="Cart items">
            <FreeShippingProgress
              subtotal={cartTotals.subtotal}
              amountRemaining={cartTotals.amountToFreeShipping}
              freeShipping={cartTotals.freeShipping}
            />

            {/* Column headings (desktop) */}
            <div className="mt-6 hidden grid-cols-[minmax(0,1fr)_100px_120px_100px_28px] gap-5 border-b border-line pb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-muted md:grid">
              <span>Product</span>
              <span>Price</span>
              <span>Quantity</span>
              <span className="text-right">Total</span>
              <span className="sr-only">Remove</span>
            </div>

            <ul className="md:mt-0">
              {cartItems.map((item) => (
                <CartItem key={item.key} item={item} />
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <Link
                to="/#products"
                className="inline-flex items-center gap-2 text-[13px] font-medium text-ink hover:text-olive"
              >
                <ArrowLeft className="h-4 w-4" />
                Continue Shopping
              </Link>

              {confirmClear ? (
                <div className="flex items-center gap-3 text-[13px]" role="alert">
                  <span className="text-muted">Remove all items?</span>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="h-8 rounded-md bg-ink px-3 text-[12px] font-semibold text-white hover:bg-olive"
                  >
                    Yes, clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="h-8 rounded-md border border-line bg-card px-3 text-[12px] font-medium text-ink hover:border-ink"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-[13px] text-muted underline decoration-line underline-offset-4 hover:text-ink hover:decoration-ink"
                >
                  Clear cart
                </button>
              )}
            </div>
          </section>

          <OrderSummary />
        </div>
      )}

      <ProductRail
        title={isEmpty ? 'Popular Right Now' : 'You May Also Like'}
        products={recommendations}
        viewAllTo="/#products"
      />
    </Container>
  );
}