import { useRef, useState } from 'react';
import { Heart, Menu, ShoppingCart, User, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { NAV_LINKS } from '../../data/siteConfig';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { useShop } from '../../hooks/useShop';
import { scrollToSection } from '../../utils/scroll';
import CartPanel from './CartPanel';
import Container from './Container';
import Logo from './Logo';
import MobileMenu from './MobileMenu';
import NavDropdown from './NavDropdown';
import { navLinkClasses } from './navStyles';
import SearchBar from './SearchBar';
import WishlistPanel from './WishlistPanel';

function HeaderIconButton({ label, count, onClick, expanded, className = '', children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count ? `${label} (${count})` : label}
      aria-expanded={expanded}
      className={`relative flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-page hover:text-olive ${className}`}
    >
      {children}
      {count > 0 && (
        <span className="absolute right-0 top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-olive px-1 text-[9px] font-semibold leading-none text-white ring-2 ring-card">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
}

export default function Navbar() {
  const {
    cartCount,
    wishlistCount,
    applyQuickAction,
    activePanel: openPanel, // 'cart' | 'wishlist' | null (shared so pages can open the cart)
    setActivePanel: setOpenPanel,
  } = useShop();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [activeLink, setActiveLink] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelRef = useRef(null);

  // Product pages belong to "Shop" in the menu.
  const currentLink = pathname === '/' ? activeLink : pathname.startsWith('/product') ? 'shop' : null;
  useClickOutside(panelRef, () => setOpenPanel(null), Boolean(openPanel));
  useLockBodyScroll(mobileOpen);

  const togglePanel = (panel) => setOpenPanel((current) => (current === panel ? null : panel));

  const handleNavigate = (link, child) => {
    setActiveLink(link.id);
    if (child?.action) applyQuickAction(child.action);
    setMobileOpen(false);

    // The footer exists on every page; everything else lives on the shop page ("/").
    if (link.target === 'footer' || pathname === '/') {
      scrollToSection(link.target);
    } else {
      navigate('/', { state: { scrollTo: link.target } });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card">
      <Container className="flex h-[62px] items-center justify-between gap-4">
        <Logo />

        {/* Desktop navigation */}
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-6 xl:gap-[32px]">
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                {link.children ? (
                  <NavDropdown
                    link={link}
                    active={currentLink === link.id}
                    onSelect={handleNavigate}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNavigate(link)}
                    className={navLinkClasses(currentLink === link.id)}
                    aria-current={currentLink === link.id ? 'page' : undefined}
                  >
                    {link.label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3 xl:gap-[18px]">
          <SearchBar className="hidden w-[180px] lg:block xl:w-[204px]" />

          <div ref={panelRef} className="relative flex items-center gap-0.5 sm:gap-3">
            <HeaderIconButton label="Account" className="hidden sm:flex">
              <User className="h-[22px] w-[22px]" strokeWidth={1.6} />
            </HeaderIconButton>

            <HeaderIconButton
              label="Wishlist"
              count={wishlistCount}
              expanded={openPanel === 'wishlist'}
              onClick={() => togglePanel('wishlist')}
            >
              <Heart className="h-[22px] w-[22px]" strokeWidth={1.6} />
            </HeaderIconButton>

            <HeaderIconButton
              label="Cart"
              count={cartCount}
              expanded={openPanel === 'cart'}
              onClick={() => togglePanel('cart')}
            >
              <ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.6} />
            </HeaderIconButton>

            {openPanel === 'wishlist' && <WishlistPanel onClose={() => setOpenPanel(null)} />}
            {openPanel === 'cart' && <CartPanel onClose={() => setOpenPanel(null)} />}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-page lg:hidden"
          >
            {mobileOpen ? <X className="h-[22px] w-[22px]" /> : <Menu className="h-[22px] w-[22px]" />}
          </button>
        </div>
      </Container>

      <MobileMenu
        open={mobileOpen}
        activeLink={currentLink}
        onNavigate={handleNavigate}
        onClose={() => setMobileOpen(false)}
      />
    </header>
  );
}