/**
 * Home page content.
 * ⚠️ Sample copy — replace text with your own brand story and offers.
 *
 * 👉 IMAGES for the home page (put them in /public/images/):
 *    home-hero.jpg                 hero, ~1920 × 900, subject on the right
 *    category-living-room.jpg      category tiles, ~900 × 900
 *    category-bedroom.jpg
 *    category-dining-room.jpg
 *    category-office.jpg
 *    category-outdoor.jpg
 *    promo-sale.jpg                promo cards, ~1200 × 800
 *    promo-new.jpg
 *    story.jpg                     brand story, portrait ~1000 × 1250
 */

export const HOME_HERO = {
  eyebrow: 'New Season Collection',
  title: ['Timeless Pieces,', 'Thoughtfully Made'],
  description:
    'Furniture and objects in natural wood, linen and stone — designed to bring calm, warmth and character to every room.',
  primaryCta: 'Shop Now',
  secondaryCta: 'Explore Categories',
  image: '/images/home-hero.jpg',
};

/** `icon` keys map to Lucide icons in FeatureStrip.jsx */
export const HOME_FEATURES = [
  { icon: 'truck', title: 'Free Delivery', text: 'On all orders over $100' },
  { icon: 'returns', title: 'Easy Returns', text: '30 days to change your mind' },
  { icon: 'warranty', title: '2-Year Warranty', text: 'On all furniture pieces' },
  { icon: 'support', title: 'Here to Help', text: 'Mon – Sat, 9:00 AM – 6:00 PM' },
];

/** `value` must match CATEGORY_OPTIONS in filterOptions.js */
export const HOME_CATEGORIES = [
  { value: 'living-room', label: 'Living Room', blurb: 'Sofas, lounge chairs & tables', image: '/images/category-living-room.jpg' },
  { value: 'bedroom', label: 'Bedroom', blurb: 'Beds, nightstands & lighting', image: '/images/category-bedroom.jpg' },
  { value: 'dining-room', label: 'Dining Room', blurb: 'Tables, chairs & sideboards', image: '/images/category-dining-room.jpg' },
  { value: 'office', label: 'Office', blurb: 'Desks, chairs & storage', image: '/images/category-office.jpg' },
  { value: 'outdoor', label: 'Outdoor', blurb: 'Loungers & dining sets', image: '/images/category-outdoor.jpg' },
];

/** Product tabs. `action` is applied when "View all" opens the shop. */
export const HOME_PRODUCT_TABS = [
  { id: 'best', label: 'Best Sellers', action: { type: 'sort', value: 'best-selling' } },
  { id: 'new', label: 'New Arrivals', action: { type: 'sort', value: 'newest' } },
  { id: 'sale', label: 'On Sale', action: { type: 'availability', value: 'on-sale' } },
];

export const HOME_PROMOS = [
  {
    id: 'sale',
    eyebrow: 'Limited Time',
    title: 'Up to 25% Off Selected Pieces',
    text: 'Sofas, beds and desks at their best prices of the season.',
    cta: 'Shop the Sale',
    action: { type: 'availability', value: 'on-sale' },
    image: '/images/promo-sale.jpg',
  },
  {
    id: 'new',
    eyebrow: 'Just Arrived',
    title: 'The Bouclé & Linen Edit',
    text: 'Soft textures and rounded forms for a cosy, modern home.',
    cta: 'Discover New In',
    action: { type: 'sort', value: 'newest' },
    image: '/images/promo-new.jpg',
  },
];

/** `icon` keys map to Lucide icons in BrandStory.jsx */
export const BRAND_STORY = {
  eyebrow: 'Our Philosophy',
  title: 'Furniture made to be lived with',
  text: 'We design pieces that feel as good as they look — honest materials, quiet details and proportions that work in real homes. Every item is chosen to age beautifully and stay with you for years.',
  values: [
    { icon: 'materials', title: 'Natural materials', text: 'Solid woods, linen, bouclé and stone.' },
    { icon: 'design', title: 'Considered design', text: 'Timeless shapes that never feel dated.' },
    { icon: 'care', title: 'Delivered with care', text: 'Packed, delivered and placed in your room.' },
  ],
  cta: 'About Us',
  image: '/images/story.jpg',
};

export const HOME_NEWSLETTER = {
  title: 'Get 15% off your first order',
  text: 'Join our newsletter for new arrivals, styling ideas and members-only offers.',
  couponCode: 'WELCOME15',
};