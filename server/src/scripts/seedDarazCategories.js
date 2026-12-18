import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Category from '../models/Category.js';
import { MAX_CATEGORY_DEPTH, nameKeyFor } from '../services/categoryTreeService.js';
import { slugify } from '../utils/catalog.js';

const ROOMS = ['living-room', 'bedroom', 'dining-room', 'office', 'outdoor'];
const HOME = 'Home & Living';

const TREE = [
  ["Women's Fashion", 'shopping-bag', [
    ['Muslim Wear', ['Abayas', 'Hijabs & Scarves', 'Prayer Clothes']],
    ['Kurtas & Shalwar Kameez', ['Kurtas', 'Kurtis', 'Shalwar Kameez Sets']],
    ['Unstitched Fabric', ['Lawn', 'Cotton', 'Chiffon', 'Winter Fabric']],
    ['Tops', ['T-Shirts', 'Blouses & Shirts', 'Tunics']],
    ['Dresses & Skirts', ['Maxi Dresses', 'Casual Dresses', 'Skirts']],
    ['Pants, Jeans & Leggings', ['Jeans', 'Trousers', 'Leggings', 'Palazzos']],
    ['Sleepwear & Innerwear', ['Nightwear', 'Bras', 'Socks']],
    ['Winter Clothing', ['Sweaters & Cardigans', 'Jackets & Coats', 'Shawls & Wraps']],
    ['Shoes', ['Heels', 'Flats & Sandals', 'Sneakers', 'Khussas', 'Slippers']],
    ['Girls Clothing', ['Dresses', 'Tops & T-Shirts', 'Pants & Jeans']],
    ['Girls Shoes', ['Sandals', 'Sneakers', 'School Shoes']],
  ]],
  ['Health & Beauty', 'sparkles', [
    ['Makeup', ['Face', 'Eyes', 'Lips', 'Nails', 'Makeup Removers']],
    ['Beauty Tools', ['Makeup Brushes', 'Hair Styling Tools', 'Skin Care Tools']],
    ['Skin Care', ['Moisturizers & Creams', 'Face Wash & Cleansers', 'Serums', 'Sunscreen', 'Face Masks']],
    ['Hair Care', ['Shampoo', 'Conditioner', 'Hair Oils', 'Hair Treatments', 'Hair Colour']],
    ['Bath & Body', ['Body Wash & Soap', 'Body Lotions', 'Hand & Foot Care', 'Hair Removal']],
    ["Men's Care", ['Shaving & Grooming', 'Beard Care', 'Deodorants']],
    ['Personal Care', ['Oral Care', 'Feminine Care', 'Ear & Eye Care']],
    ['Fragrances', ["Men's Fragrances", "Women's Fragrances", 'Unisex Fragrances', 'Attar']],
    ['Medical Supplies', ['First Aid', 'Health Monitors', 'Masks & Protection', 'Mobility Aids']],
  ]],
  ["Men's Fashion", 'shirt', [
    ['T-Shirts & Tanks', ['Printed T-Shirts', 'Plain T-Shirts', 'Tank Tops']],
    ['Shirts & Polo', ['Casual Shirts', 'Formal Shirts', 'Polo Shirts']],
    ['Pants & Jeans', ['Jeans', 'Chinos', 'Formal Trousers']],
    ['Shorts, Joggers & Sweats', ['Shorts', 'Joggers', 'Tracksuits']],
    ['Kurtas & Shalwar Kameez', ['Kurtas', 'Shalwar Kameez', 'Waistcoats']],
    ['Unstitched Fabric', ['Summer Fabric', 'Winter Fabric']],
    ['Winter Clothing', ['Jackets & Coats', 'Sweaters', 'Hoodies & Sweatshirts']],
    ['Inner Wear', ['Briefs & Boxers', 'Vests', 'Socks']],
    ['Shoes', ['Sneakers', 'Formal Shoes', 'Sandals & Slippers', 'Peshawari Chappal', 'Boots']],
    ['Accessories', ['Belts', 'Wallets', 'Caps & Hats', 'Ties & Cufflinks']],
    ["Boy's Clothing", ['T-Shirts & Shirts', 'Pants & Jeans', 'Kurtas']],
    ["Boy's Shoes", ['Sneakers', 'Sandals', 'School Shoes']],
    ["Boy's Accessories", ['Caps', 'Bags', 'Belts']],
  ]],
  ['Watches, Bags & Jewellery', 'watch', [
    ["Men's Watches", ['Analog', 'Digital', 'Chronograph']],
    ["Women's Watches", ['Analog', 'Fashion', 'Bracelet Watches']],
    ["Kid's Watches", ['Analog', 'Digital']],
    ["Women's Bags", ['Handbags', 'Shoulder Bags', 'Clutches', 'Wallets', 'Backpacks']],
    ["Men's Bags", ['Backpacks', 'Messenger Bags', 'Laptop Bags', 'Travel Bags']],
    ['Luggage & Suitcase', ['Suitcases', 'Travel Bags', 'Travel Accessories']],
    ["Women's Jewellery", ['Earrings', 'Necklaces & Pendants', 'Rings', 'Bangles & Bracelets', 'Jewellery Sets']],
    ["Men's Jewellery", ['Rings', 'Bracelets', 'Chains']],
    ["Men's Accessories", ['Belts', 'Wallets', 'Cufflinks & Tie Clips']],
    ["Women's Accessories", ['Hair Accessories', 'Scarves', 'Belts']],
    ['Sunglasses & Eyewear', ["Men's Sunglasses", "Women's Sunglasses", 'Eyeglasses & Frames']],
  ]],
  ['Electronic Devices', 'smartphone', [
    ['Mobiles', ['Smartphones', 'Feature Phones', 'Refurbished Phones']],
    ['Tablets', ['Android Tablets', "Kids' Tablets"]],
    ['Laptops', ['Traditional Laptops', 'Gaming Laptops', '2-in-1 Laptops', 'Refurbished Laptops']],
    ['Desktops', ['All-in-One', 'Gaming Desktops', 'Mini PCs']],
    ['Smart Watches & Bands', ['Smart Watches', 'Fitness Bands']],
    ['Cameras', ['DSLR Cameras', 'Mirrorless Cameras', 'Point & Shoot', 'Action Cameras', 'Security Cameras', 'Drones']],
    ['Gaming Consoles', ['Consoles', 'Video Games']],
  ]],
  ['Electronic Accessories', 'headphones', [
    ['Mobile Accessories', ['Phone Cases', 'Screen Protectors', 'Chargers & Cables', 'Power Banks', 'Car Mounts & Chargers']],
    ['Audio', ['Headphones', 'Wireless Earbuds', 'Bluetooth Speakers', 'Microphones']],
    ['Wearables', ['Watch Straps', 'VR Headsets']],
    ['Computer Accessories', ['Keyboards', 'Mice', 'Monitors', 'Webcams', 'Cooling Pads']],
    ['Storage', ['External Hard Drives', 'USB Flash Drives', 'Memory Cards', 'SSDs']],
    ['Printers', ['Printers', 'Ink & Toner', 'Scanners']],
    ['Network Components', ['Routers', 'Wi-Fi Extenders', 'Network Switches']],
    ['Camera Accessories', ['Tripods & Stands', 'Lenses', 'Camera Bags', 'Lighting & Studio']],
    ['Gaming Accessories', ['Controllers', 'Gaming Headsets', 'Gaming Keyboards & Mice']],
  ]],
  ['TV & Home Appliances', 'tv', [
    ['Televisions', ['Smart TVs', 'LED TVs', '4K & OLED TVs']],
    ['TV Accessories', ['Wall Mounts', 'Remote Controls', 'Streaming Devices']],
    ['Home Audio & Theater', ['Soundbars', 'Home Theater Systems', 'Portable Players']],
    ['Projectors & Players', ['Projectors', 'Media Players']],
    ['Refrigerators & Freezers', ['Refrigerators', 'Freezers', 'Mini Fridges']],
    ['Washing Machines', ['Automatic', 'Semi-Automatic', 'Dryers']],
    ['Kitchen Appliances', ['Microwaves & Ovens', 'Blenders & Juicers', 'Air Fryers', 'Electric Kettles', 'Toasters & Sandwich Makers', 'Food Processors', 'Water Dispensers']],
    ['Cooling & Heating', ['Air Conditioners', 'Air Coolers', 'Fans', 'Room Heaters', 'Geysers']],
    ['Irons & Garment Care', ['Irons', 'Garment Steamers']],
    ['Vacuums & Floor Care', ['Vacuum Cleaners', 'Robot Vacuums']],
    ['Generator, UPS & Solar', ['Generators', 'UPS & Inverters', 'Solar Panels', 'Batteries']],
  ]],
  ['Groceries & Pets', 'shopping-basket', [
    ['Breakfast, Choco & Snacks', ['Cereals', 'Biscuits & Cookies', 'Chocolates', 'Chips & Snacks', 'Jams & Spreads']],
    ['Beverages', ['Tea', 'Coffee', 'Juices', 'Soft Drinks', 'Water']],
    ['Food Staples', ['Rice', 'Flour & Atta', 'Cooking Oil & Ghee', 'Pulses & Lentils', 'Spices & Masala', 'Sugar & Salt']],
    ['Frozen Food', ['Frozen Snacks', 'Frozen Meat', 'Ice Cream']],
    ['Laundry & Household', ['Detergents', 'Dishwashing', 'Cleaners', 'Tissues & Paper', 'Air Fresheners']],
    ['Cat', ['Cat Food', 'Cat Litter', 'Cat Accessories']],
    ['Dog', ['Dog Food', 'Dog Accessories', 'Dog Grooming']],
    ['Fish', ['Fish Food', 'Aquariums & Accessories']],
    ['Birds', ['Bird Food', 'Cages & Accessories']],
  ]],
  ['Mother & Baby', 'baby', [
    ['Milk Formula & Baby Food', ['Infant Formula', 'Baby Cereal', 'Baby Snacks']],
    ['Diapering & Potty', ['Diapers', 'Wipes', 'Potty Training', 'Changing Mats']],
    ['Feeding', ['Bottles & Nipples', 'Breast Pumps', 'Bibs & Burp Cloths', 'Sippy Cups']],
    ['Maternity Care', ['Maternity Wear', 'Nursing Covers', 'Mum Skin Care']],
    ['Baby Gear', ['Strollers', 'Car Seats', 'Baby Carriers', 'Walkers & Bouncers']],
    ['Nursery', ['Cribs & Cots', 'Baby Bedding', 'Baby Monitors']],
    ['Baby Personal Care', ['Baby Bath', 'Baby Skin Care', 'Baby Health']],
    ['Clothing & Accessories', ['Newborn Clothing', 'Baby Boys', 'Baby Girls', 'Baby Shoes']],
    ['Baby & Toddler Toys', ['Activity Toys', 'Bath Toys', 'Soft Toys']],
    ['Remote Control & Vehicles', ['RC Cars', 'RC Helicopters', 'Ride-On Cars']],
    ['Sports & Outdoor Play', ['Bicycles & Tricycles', 'Swings & Slides', 'Pools & Water Toys']],
    ['Toys & Games', ['Educational Toys', 'Dolls & Accessories', 'Action Figures', 'Puzzles', 'Board Games', 'Building Blocks']],
  ]],
  [HOME, 'home', [
    ['Bath', ['Towels', 'Bath Mats', 'Bathroom Accessories', 'Shower Curtains']],
    ['Bedding', ['Bed Sheets', 'Comforters & Quilts', 'Pillows & Covers', 'Blankets', 'Mattress Protectors']],
    ['Decor', ['Wall Decor', 'Clocks', 'Vases & Plants', 'Rugs & Carpets', 'Curtains', 'Candles & Fragrances']],
    ['Kitchen & Dining', ['Cookware', 'Dinnerware', 'Kitchen Storage', 'Kitchen Utensils', 'Drinkware']],
    ['Lighting', ['Ceiling Lights', 'Lamps', 'Light Bulbs', 'Outdoor Lighting']],
    ['Laundry & Cleaning', ['Cleaning Tools', 'Laundry Baskets', 'Drying Racks']],
    ['Storage & Organisation', ['Storage Boxes', 'Hangers', 'Shoe Racks', 'Wardrobe Organisers']],
    ['Tools, DIY & Outdoor', ['Power Tools', 'Hand Tools', 'Gardening', 'Electrical & Hardware']],
    ['Stationery & Craft', ['Notebooks & Paper', 'Pens & Writing', 'Art Supplies', 'Office Supplies']],
    ['Media, Music & Books', ['Books', 'Musical Instruments']],
  ]],
  ['Sports & Outdoor', 'dumbbell', [
    ['Exercise & Fitness', ['Treadmills & Cardio', 'Dumbbells & Weights', 'Yoga & Mats', 'Resistance Bands', 'Fitness Accessories']],
    ['Supplements', ['Protein', 'Vitamins & Minerals', 'Weight Management']],
    ['Shoes & Clothing', ["Men's Sportswear", "Women's Sportswear", 'Sports Shoes']],
    ['Team Sports', ['Cricket', 'Football', 'Hockey', 'Basketball', 'Volleyball']],
    ['Racket Sports', ['Badminton', 'Tennis', 'Table Tennis', 'Squash']],
    ['Outdoor Recreation', ['Camping & Hiking', 'Cycling', 'Fishing', 'Skates & Scooters']],
    ['Fitness Gadgets', ['Fitness Trackers', 'Smart Scales', 'Heart Rate Monitors']],
    ['Sports Accessories', ['Water Bottles', 'Sports Bags', 'Protective Gear']],
  ]],
  ['Automotive & Motorbike', 'car', [
    ['Automotive', ['Car Accessories', 'Car Care', 'Car Electronics', 'Oils & Fluids', 'Tyres & Wheels', 'Car Parts']],
    ['Motorcycle', ['Helmets', 'Riding Gear', 'Motorcycle Accessories', 'Motorcycle Parts']],
    ['Loaders & Rickshaw', ['Loaders', 'Rickshaws', 'Spare Parts']],
  ]],
];

const toSlug = (name) => slugify(String(name).replace(/['’]/g, ''));

try {
  await connectDB();

  const existing = await Category.find({}).lean();
  const byKey = new Map(existing.map((category) => [category.nameKey, category]));
  const slugs = new Set(existing.map((category) => category.slug));
  const toInsert = [];

  const freeSlug = (name, parentSlug) => {
    const base = toSlug(name);
    const candidates = parentSlug ? [base, toSlug(`${parentSlug} ${name}`)] : [base];
    for (const candidate of candidates) if (candidate && !slugs.has(candidate)) return candidate;
    const stem = candidates[candidates.length - 1] || 'category';
    for (let n = 2; ; n += 1) if (!slugs.has(`${stem}-${n}`)) return `${stem}-${n}`;
  };

  const ensure = (name, parent, { icon = '', sortOrder = 100 } = {}) => {
    const key = nameKeyFor(name, parent ? parent._id : null);
    const found = byKey.get(key);
    if (found) return { category: found, created: false };
    const category = {
      _id: new mongoose.Types.ObjectId(),
      name,
      nameKey: key,
      slug: freeSlug(name, parent?.slug),
      parent: parent ? parent._id : null,
      icon,
      description: '',
      status: 'active',
      approvalStatus: 'approved',
      createdByRole: 'system',
      sortOrder,
    };
    byKey.set(key, category);
    slugs.add(category.slug);
    toInsert.push(category);
    return { category, created: true };
  };

  const summary = [];
  let homeCategory = null;

  TREE.forEach(([name, icon, children], topIndex) => {
    const top = ensure(name, null, { icon, sortOrder: (topIndex + 1) * 10 }).category;
    if (name === HOME) homeCategory = top;
    let subs = 0;
    let leaves = 0;
    children.forEach(([childName, grandchildren], childIndex) => {
      const child = ensure(childName, top, { sortOrder: 10 + childIndex * 10 }).category;
      subs += 1;
      grandchildren.forEach((leafName, leafIndex) => {
        ensure(leafName, child, { sortOrder: 10 + leafIndex * 10 });
        leaves += 1;
      });
    });
    summary.push(`   ${name}: ${subs} sub-categories, ${leaves} below them`);
  });

  if (toInsert.length) await Category.insertMany(toInsert, { ordered: true });

  const moved = [];
  const skipped = [];
  if (homeCategory) {
    const all = await Category.find({}, { _id: 1, parent: 1 }).lean();
    const children = new Map();
    for (const item of all) {
      const key = item.parent ? String(item.parent) : '';
      if (!children.has(key)) children.set(key, []);
      children.get(key).push(String(item._id));
    }
    const height = (id) => 1 + Math.max(0, ...(children.get(id) || []).map(height));

    for (const slug of ROOMS) {
      const room = await Category.findOne({ slug });
      if (!room || room.parent) continue;
      if (1 + height(String(room._id)) > MAX_CATEGORY_DEPTH) {
        skipped.push(`${room.name} (it has sub-categories that would go past 3 levels)`);
        continue;
      }
      const nameKey = nameKeyFor(room.name, homeCategory._id);
      if (await Category.exists({ nameKey, _id: { $ne: room._id } })) {
        skipped.push(`${room.name} (Home & Living already has a category with this name)`);
        continue;
      }
      room.parent = homeCategory._id;
      room.nameKey = nameKey;
      await room.save();
      moved.push(room.name);
    }
  }

  console.log(`\n✅ Daraz-style categories ready: ${toInsert.length} added, ${TREE.length} main categories.`);
  console.log(summary.join('\n'));
  if (moved.length) console.log(`📦 Moved under ${HOME}: ${moved.join(', ')}`);
  if (skipped.length) console.log(`⚠️  Not moved: ${skipped.join('; ')}`);
  if (!toInsert.length && !moved.length) console.log('   Nothing new — everything was already there.');
  console.log('   Edit, hide or add more in Admin → Categories.\n');
} catch (error) {
  console.error('❌ Could not add the categories:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}