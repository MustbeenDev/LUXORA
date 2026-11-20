/**
 * Hero carousel slides.
 *
 * 👉 IMAGES: put your banner photos in /public/images/ using these file names
 *    (recommended size 1920 × 600 or wider, landscape, subject on the right).
 *    Until a file exists, a neutral placeholder is shown automatically.
 */
export const HERO_SLIDES = [
  {
    id: 'modern-living',
    eyebrow: 'Exclusive Collection',
    title: ['Modern Furniture', 'for a Better Living'],
    description: 'Discover timeless designs, premium quality and unmatched comfort.',
    cta: 'Explore Collection',
    image: '/images/banner.jpg', // 👈 main banner image
  },
  {
    id: 'new-arrivals',
    eyebrow: 'New Arrivals',
    title: ['Crafted for Comfort,', 'Made to Last'],
    description: 'Fresh silhouettes in natural oak, linen and bouclé for every room.',
    cta: 'Shop New In',
    image: '/images/banner-2.jpg', // 👈 slide 2
  },
  {
    id: 'dining',
    eyebrow: 'Dining Collection',
    title: ['Gather Around', 'Timeless Design'],
    description: 'Solid walnut tables and sculpted chairs made for long dinners.',
    cta: 'Explore Dining',
    image: '/images/banner-3.jpg', // 👈 slide 3
  },
  {
    id: 'seasonal-sale',
    eyebrow: 'Seasonal Offer',
    title: ['Up to 25% Off', 'Selected Pieces'],
    description: 'Limited-time savings on our most-loved sofas, beds and desks.',
    cta: 'Shop the Sale',
    image: '/images/banner-4.jpg', // 👈 slide 4
  },
];

export const HERO_AUTOPLAY_MS = 6000;
