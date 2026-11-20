/**
 * Site-wide content: brand, navigation, contact and footer links.
 * Change text here instead of hunting through components.
 */

export const BRAND = {
  name: 'LUXORA',
  tagline: 'Furniture & Living',
  description: 'Elevate your space with timeless designs and premium quality.',
  copyrightName: 'Luxora',
};

export const ANNOUNCEMENT = {
  shipping: 'Free Shipping on Orders Over $100',
  slogan: 'Modern Living, Better Life',
};

export const SUPPORT = {
  phone: '+92 300 1234567',
  phoneHref: 'tel:+923001234567',
  email: 'support@luxora.com',
  hours: 'Mon – Sat, 9:00 AM – 6:00 PM',
};

/**
 * Main navigation.
 * `target`  — id of the section to scroll to ('top', 'products', 'footer').
 * `action`  — optional catalogue action applied before scrolling
 *             (see `applyQuickAction` in src/hooks/useCatalog.js).
 * Swap `target` for router paths once you add more pages.
 */
export const NAV_LINKS = [
  { id: 'home', label: 'Home', target: 'top' },
  {
    id: 'shop',
    label: 'Shop',
    target: 'products',
    children: [
      { label: 'All Furniture', action: { type: 'reset' } },
      { label: 'Living Room', action: { type: 'category', value: 'living-room' } },
      { label: 'Bedroom', action: { type: 'category', value: 'bedroom' } },
      { label: 'Dining Room', action: { type: 'category', value: 'dining-room' } },
      { label: 'Office', action: { type: 'category', value: 'office' } },
      { label: 'Outdoor', action: { type: 'category', value: 'outdoor' } },
    ],
  },
  {
    id: 'collections',
    label: 'Collections',
    target: 'products',
    children: [
      { label: 'New Arrivals', action: { type: 'sort', value: 'newest' } },
      { label: 'Best Sellers', action: { type: 'sort', value: 'best-selling' } },
      { label: 'On Sale', action: { type: 'availability', value: 'on-sale' } },
      { label: 'View All', action: { type: 'reset' } },
    ],
  },
  { id: 'about', label: 'About', target: 'footer' },
  { id: 'blog', label: 'Blog', target: 'footer' },
  { id: 'contact', label: 'Contact', target: 'footer' },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Quick Links',
    links: [
      { label: 'Home', href: '#top' },
      { label: 'Shop', href: '#products' },
      { label: 'Collections', href: '#products' },
      { label: 'About', href: '#footer' },
      { label: 'Contact', href: '#footer' },
    ],
  },
  {
    title: 'Customer Care',
    links: [
      { label: 'FAQs', href: '#footer' },
      { label: 'Shipping', href: '#footer' },
      { label: 'Returns', href: '#footer' },
      { label: 'Track Order', href: '#footer' },
      { label: 'Support', href: '#footer' },
    ],
  },
];

export const LEGAL_LINKS = [
  { label: 'Privacy Policy', href: '#footer' },
  { label: 'Terms & Conditions', href: '#footer' },
  { label: 'Cookies Settings', href: '#footer' },
];

/** `icon` keys map to components in src/components/common/SocialIcons.jsx */
export const SOCIAL_LINKS = [
  { label: 'Facebook', icon: 'facebook', href: 'https://facebook.com' },
  { label: 'Instagram', icon: 'instagram', href: 'https://instagram.com' },
  { label: 'Pinterest', icon: 'pinterest', href: 'https://pinterest.com' },
  { label: 'YouTube', icon: 'youtube', href: 'https://youtube.com' },
  { label: 'X', icon: 'x', href: 'https://x.com' },
];

export const FOOTER_PROMO = {
  title: 'Get 15% OFF',
  subtitle: 'Your First Order',
  cta: 'Shop Now',
  // 👉 Add your promo image at: /public/images/promo.jpg
  image: '/images/promo.jpg',
};
