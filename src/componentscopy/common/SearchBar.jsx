import { Search, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { useShop } from '../../hooks/useShop';
import { scrollToSection } from '../../utils/scroll';

/** Live product search — filters the grid as you type, Enter jumps to the results. */
export default function SearchBar({ className = '', onSubmitted }) {
  const { searchQuery, setSearchQuery } = useShop();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Results live on the shop page, so Enter on any other page goes there.
  const handleSubmit = (event) => {
    event.preventDefault();
    if (pathname === '/shop') scrollToSection('products');
    else navigate('/shop', { state: { scrollTo: 'products' } });
    onSubmitted?.();
  };

  return (
    <form role="search" onSubmit={handleSubmit} className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-[19.2px] w-[19.2px] -translate-y-1/2 text-ink"
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <input
        type="search"
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder="Search products..."
        aria-label="Search products"
        className="h-8 w-full rounded-full border border-line bg-card pl-[34px] pr-9 text-[15px] lg:text-[14.5px] text-ink placeholder:text-[14.4px] lg:placeholder:text-[13.8px] placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => setSearchQuery('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-page hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
  );
}