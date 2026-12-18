import {
  Apple,
  Armchair,
  Baby,
  Bath,
  Bed,
  Bike,
  BookOpen,
  Briefcase,
  Camera,
  Car,
  Dumbbell,
  Gamepad2,
  Gem,
  Gift,
  Headphones,
  HeartPulse,
  House,
  Lamp,
  Laptop,
  Paintbrush,
  PawPrint,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  Tag,
  Trees,
  Tv,
  Utensils,
  Watch,
  Wrench,
} from 'lucide-react';

/**
 * Icons an admin can give a category (Admin → Categories). The keys match
 * CATEGORY_ICONS in server/src/services/categoryTreeService.js.
 */
const ICONS = {
  sofa: Sofa,
  bed: Bed,
  armchair: Armchair,
  lamp: Lamp,
  utensils: Utensils,
  briefcase: Briefcase,
  trees: Trees,
  bath: Bath,
  home: House,
  paint: Paintbrush,
  tv: Tv,
  smartphone: Smartphone,
  laptop: Laptop,
  headphones: Headphones,
  camera: Camera,
  watch: Watch,
  shirt: Shirt,
  gem: Gem,
  baby: Baby,
  gamepad: Gamepad2,
  'heart-pulse': HeartPulse,
  sparkles: Sparkles,
  'shopping-basket': ShoppingBasket,
  apple: Apple,
  dumbbell: Dumbbell,
  bike: Bike,
  car: Car,
  book: BookOpen,
  paw: PawPrint,
  gift: Gift,
  wrench: Wrench,
  tag: Tag,
};

// Older categories have no icon: pick a fitting one from the slug.
const BY_SLUG = {
  'living-room': 'sofa',
  bedroom: 'bed',
  'dining-room': 'utensils',
  office: 'briefcase',
  outdoor: 'trees',
  lighting: 'lamp',
};


export default function CategoryIcon({ icon, slug, className = 'h-4 w-4', strokeWidth = 1.8 }) {
  const Icon = ICONS[icon] || ICONS[BY_SLUG[slug]] || Tag;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}