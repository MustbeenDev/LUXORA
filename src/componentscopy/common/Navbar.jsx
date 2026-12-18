import { useRef, useState } from 'react';
import { Heart, Menu, ShoppingCart, User, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useNavLinks } from '../../hooks/useNavLinks';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { useAuth } from '../../hooks/useAuth';
import { useShop } from '../../hooks/useShop';
import { scrollToSection } from '../../utils/scroll';
import AccountPanel from './AccountPanel';
import CartPanel from './CartPanel';
import CategoryBar from './CategoryBar';
import Container from './Container';
import Logo from './Logo';
import MobileMenu from './MobileMenu';
import NavDropdown from './NavDropdown';
import { navLinkClasses } from './navStyles';
import SearchBar from './SearchBar';
import WishlistPanel from './WishlistPanel';

function HeaderIconButton({ label, count, onClick, expanded, indicator = false, className = '', children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count ? `${label} (${count})` : label}
      aria-expanded={expanded}
      className={`relative flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-page hover:text-olive ${className}`}
    >
      {children}
      {indicator && (
        <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-olive ring-2 ring-card" aria-hidden="true" />
      )}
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
    activePanel: openPanel, // 'account' | 'cart' | 'wishlist' | null (shared so pages can open the cart)
    setActivePanel: setOpenPanel,
  } = useShop();
  const { user } = useAuth();
  const navLinks = useNavLinks();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [activeLink, setActiveLink] = useState('shop');
  const [activeDropdownItem, setActiveDropdownItem] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelRef = useRef(null);

  // Which menu item is underlined: Shop/Collections on "/shop", Shop on product pages,
  // otherwise the link whose `path` matches the page — including pages inside it (/blog/…).
  const getCurrentLink = () => {
    if (pathname === '/shop') return activeLink === 'collections' ? 'collections' : 'shop';
    if (pathname.startsWith('/product') || pathname.startsWith('/category/')) return 'shop';
    const match = navLinks.find(
      (link) => link.path === pathname || (link.path && link.path !== '/' && pathname.startsWith(`${link.path}/`)),
    );
    return match?.id ?? null;
  };
  const currentLink = getCurrentLink();

  useClickOutside(panelRef, () => setOpenPanel(null), Boolean(openPanel));
  useLockBodyScroll(mobileOpen);

  const togglePanel = (panel) => setOpenPanel((current) => (current === panel ? null : panel));

  const handleNavigate = (link, child) => {
    setActiveLink(link.id);
    setMobileOpen(false);

    // Menu items with their own page (e.g. Shop → a category page).
    if (child?.to) {
      navigate(child.to);
      return;
    }
    if (child?.action) applyQuickAction(child.action);

    // Links without a page yet scroll to the footer, which is on every page.
    if (!link.path) {
      scrollToSection(link.target ?? 'footer');
      return;
    }

    // Already on that page → just scroll; otherwise open it (Shop links land on the products).
    if (pathname === link.path) {
      scrollToSection(link.target ?? 'top');
    } else {
      navigate(link.path, link.target ? { state: { scrollTo: link.target } } : undefined);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card">
      <Container className="flex h-[62px] items-center justify-between gap-4">
        <Logo />

        {/* Desktop navigation */}
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-[14px] xl:gap-[32px]">
            {navLinks.map((link) => (
              <li key={link.id}>
                {link.children ? (
                  <NavDropdown
                    link={link}
                    active={currentLink === link.id}
                    onSelect={handleNavigate}
                    activeItem={activeDropdownItem}
                    onActiveItemChange={setActiveDropdownItem}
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
          <SearchBar className="hidden w-[176px] lg:block xl:w-[245px]" />

          <div ref={panelRef} className="relative flex items-center gap-0.5 sm:gap-3">
            <HeaderIconButton
              label={user ? `Account: ${user.firstName}` : 'Account'}
              expanded={openPanel === 'account'}
              onClick={() => togglePanel('account')}
              indicator={Boolean(user)}
              className="hidden sm:flex"
            >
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

            {openPanel === 'account' && <AccountPanel onClose={() => setOpenPanel(null)} />}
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

      {/* Desktop: "Categories" menu + main category links (Admin → Categories) */}
      <CategoryBar />

      <MobileMenu
        open={mobileOpen}
        activeLink={currentLink}
        activeItem={activeDropdownItem}
        onActiveItemChange={setActiveDropdownItem}
        onNavigate={handleNavigate}
        onClose={() => {
          setMobileOpen(false);
        }}
      />
    </header>
  );
}