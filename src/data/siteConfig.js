/**
 * Site-wide content: brand, navigation, contact and footer links.
 * Change text here instead of hunting through components.
 *
 * The announcement bar and contact details come from the store settings
 * (Admin → Settings, defaults in src/data/storeSettings.js).
 */
import { formatWholePrice } from '../utils/format';
import { STORE_SETTINGS } from './storeSettings';

const { announcement, delivery, contact } = STORE_SETTINGS;

export const BRAND = {
  name: 'LUXORA',
  tagline: 'Furniture & Living',
  description: 'Elevate your space with timeless designs and premium quality.',
  copyrightName: 'Luxora',
};

export const ANNOUNCEMENT = {
  shipping: announcement.shipping || `Free Shipping on Orders Over ${formatWholePrice(delivery.freeOver)}`,
  slogan: announcement.slogan,
};

const address = contact.address.filter(Boolean);

/** Contact details (used on Contact, About, FAQ, policies and the top bar). */
export const SUPPORT = {
  phone: contact.phone,
  phoneHref: `tel:${contact.phone.replace(/[^\d+]/g, '')}`,
  whatsapp: contact.whatsapp,
  whatsappHref: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`,
  email: contact.email,
  hours: contact.hours,
  replyTime: contact.replyTime,
  address,
  mapHref: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.join(', '))}`,
};

/**
 * Topics in the Contact form's "What is it about?" dropdown.
 * `needsOrder`: the form also asks for the order number.
 */
export const CONTACT_TOPICS = [
  { value: 'order', label: 'An existing order', needsOrder: true },
  { value: 'product', label: 'A product question' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'returns', label: 'Returns & refunds', needsOrder: true },
  { value: 'trade', label: 'Trade & bulk orders' },
  { value: 'other', label: 'Something else' },
];

/**
 * Main navigation.
 * `path`    — page to open.
 * `target`  — optional section to scroll to on that page, e.g. 'products'.
 * `action`  — optional catalogue action applied first
 *             (see `applyQuickAction` in src/hooks/useCatalog.js).
 */
export const NAV_LINKS = [
  { id: 'home', label: 'Home', path: '/' },
  {
    id: 'shop',
    label: 'Shop',
    path: '/shop',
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
    path: '/shop',
    target: 'products',
    children: [
      { label: 'New Arrivals', action: { type: 'sort', value: 'newest' } },
      { label: 'Best Sellers', action: { type: 'sort', value: 'best-selling' } },
      { label: 'On Sale', action: { type: 'availability', value: 'on-sale' } },
      { label: 'View All', action: { type: 'reset' } },
    ],
  },
  { id: 'offers', label: 'Offers', path: '/offers' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'blog', label: 'Blog', path: '/blog' },
  { id: 'contact', label: 'Contact', path: '/contact' },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Quick Links',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Shop', href: '/shop' },
      { label: 'Collections', href: '/shop' },
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Customer Care',
    links: [
      { label: 'FAQs', href: '/faq' },
      { label: 'Shipping', href: '/policies/shipping' },
      { label: 'Returns', href: '/policies/returns' },
      { label: 'Track Order', href: '/track-order' },
      { label: 'Support', href: '/contact' },
    ],
  },
];

export const LEGAL_LINKS = [
  { label: 'Privacy Policy', href: '/policies/privacy' },
  { label: 'Terms & Conditions', href: '/policies/terms' },
  { label: 'Cookies Settings', href: '/policies/cookies#cookie-preferences' },
];

/** `icon` keys map to components in src/componentscopy/common/SocialIcons.jsx */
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