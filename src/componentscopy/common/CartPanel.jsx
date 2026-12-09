import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { useShop } from '../../hooks/useShop';
import { formatPrice } from '../../utils/format';
import { getProductPath } from '../../utils/product';
import HeaderPanel from './HeaderPanel';
import ImageWithFallback from './ImageWithFallback';
import { getEffectivePrice } from '../../utils/offers';

export default function CartPanel({ onClose }) {
  const { cartItems, cartCount, cartSubtotal, updateQuantity, removeFromCart } = useShop();

  const footer = cartItems.length ? (
    <>
      <div className="mb-3 flex items-center justify-between text-[13px]">
        <span className="text-muted">Subtotal</span>
        <span className="text-[15px] font-semibold text-ink">{formatPrice(cartSubtotal)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Link
          to="/cart"
          onClick={onClose}
          className="flex h-9 items-center justify-center rounded-md border border-ink text-[12px] font-semibold text-ink hover:bg-ink hover:text-white"
        >
          View Cart
        </Link>
        <Link
          to="/checkout"
          onClick={onClose}
          className="flex h-9 items-center justify-center rounded-md bg-ink text-[12px] font-semibold text-white hover:bg-olive"
        >
          Checkout
        </Link>
      </div>
    </>
  ) : null;

  return (
    <HeaderPanel title="Your Cart" count={cartCount} onClose={onClose} footer={footer}>
      {cartItems.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <ShoppingCart className="mb-3 h-8 w-8 text-line" strokeWidth={1.5} />
          <p className="text-[13px] font-medium text-ink">Your cart is empty</p>
          <p className="mt-1 text-[12px] text-muted">Add a piece you love to get started.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {cartItems.map(({ key, product, quantity, finishLabel }) => (
            <li key={key} className="flex gap-3 px-4 py-3">
              <ImageWithFallback
                src={product.image}
                alt={product.name}
                showLabel={false}
                className="h-14 w-16 shrink-0 rounded-md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={getProductPath(product)}
                    onClick={onClose}
                    className="truncate text-[13px] font-medium text-ink hover:text-olive"
                  >
                    {product.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFromCart(key)}
                    aria-label={`Remove ${product.name}`}
                    className="text-muted hover:text-ink"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </div>
                <p className="text-[11px] text-muted">Finish: {finishLabel}</p>
                <div className="mt-1.5 flex items-center justify-between">
                  <div className="flex items-center rounded-md border border-line">
                    <button
                      type="button"
                      onClick={() => updateQuantity(key, quantity - 1)}
                      aria-label="Decrease quantity"
                      className="flex h-6 w-6 items-center justify-center text-muted hover:text-ink"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-[12px] font-medium text-ink">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(key, quantity + 1)}
                      disabled={quantity >= (Number.isInteger(product.stockQuantity) ? product.stockQuantity : (product.inStock ? 25 : 0))}
                      aria-label="Increase quantity"
                      className="flex h-6 w-6 items-center justify-center text-muted hover:text-ink"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="text-[13px] font-semibold text-ink">
                    {formatPrice(getEffectivePrice(product) * quantity)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </HeaderPanel>
  );
}