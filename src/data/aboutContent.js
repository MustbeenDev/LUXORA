/**
 * About page (/about).
 * ⚠️ Sample story and numbers — replace them with your real ones.
 *
 * 👉 IMAGES (put them in /public/images/):
 *    about-hero.jpg       wide photo of a styled room, ~1800 × 800
 *    about-workshop.jpg   workshop / making photo, portrait ~900 × 1100
 *    about-showroom.jpg   showroom photo, ~1200 × 900
 */

export const ABOUT_HERO = {
  eyebrow: 'About Us',
  title: 'Designed for the way you live',
  text: 'We make calm, honest furniture for real homes — pieces that feel good to use every day and only get better with time.',
  image: '/images/about-hero.jpg',
};

export const ABOUT_STATS = [
  { value: '12+', label: 'Years of making' },
  { value: '25k', label: 'Homes furnished' },
  { value: '300+', label: 'Pieces designed' },
  { value: '4.8/5', label: 'Average rating' },
];

export const ABOUT_STORY = {
  eyebrow: 'Our Story',
  title: 'From a small workshop to homes across the country',
  paragraphs: [
    'Luxora began in a small Lahore workshop with a simple idea: furniture should be beautiful, comfortable and built to last — without costing the earth.',
    'Today our designers and craftspeople still work side by side. Every piece is sketched, prototyped and lived with before it reaches our collection, so the details are right when it reaches yours.',
  ],
  image: '/images/about-workshop.jpg',
};

/** `icon` keys map to Lucide icons in src/pages/About.jsx */
export const ABOUT_VALUES = [
  { icon: 'materials', title: 'Natural materials', text: 'Solid woods, linen, bouclé and stone, chosen to age beautifully.' },
  { icon: 'craft', title: 'Made to last', text: 'Strong frames and careful joinery, backed by a 2-year warranty.' },
  { icon: 'design', title: 'Timeless design', text: 'Quiet, considered shapes that suit any room and never feel dated.' },
  { icon: 'people', title: 'Fair partnerships', text: 'We work with local makers and pay fairly for skilled work.' },
];

export const ABOUT_PROCESS = [
  { title: 'Design', text: 'Every piece starts as a sketch in our studio and is refined through full-size prototypes.' },
  { title: 'Source', text: 'We choose responsibly sourced timber and natural fabrics from trusted suppliers.' },
  { title: 'Craft', text: 'Skilled makers build each piece by hand, with a quality check at every stage.' },
  { title: 'Deliver', text: 'Our own team delivers, carries it to your room and takes the packaging away.' },
];

export const ABOUT_SHOWROOM = {
  eyebrow: 'Visit Us',
  title: 'Come and see it in person',
  text: 'Sit on the sofas, feel the fabrics and get advice from our design team at our showroom.',
  image: '/images/about-showroom.jpg',
};