import Category from '../models/Category.js';
import ChartOfAccount from '../models/ChartOfAccount.js';
import Product from '../models/Product.js';
import { DEFAULT_ACCOUNTS } from '../controllers/accountingSetupController.js';

export const DEFAULT_CATEGORIES = [
  { slug: 'living-room', name: 'Living Room', sortOrder: 1 },
  { slug: 'bedroom', name: 'Bedroom', sortOrder: 2 },
  { slug: 'dining-room', name: 'Dining Room', sortOrder: 3 },
  { slug: 'office', name: 'Office', sortOrder: 4 },
  { slug: 'outdoor', name: 'Outdoor', sortOrder: 5 },
];

const titleCase = (slug) =>
  String(slug)
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export async function ensureDefaultCategories() {
  const used = await Product.distinct('category');
  const wanted = [...DEFAULT_CATEGORIES];

  for (const slug of used) {
    if (slug && !wanted.some((category) => category.slug === slug)) {
      wanted.push({ slug, name: titleCase(slug), sortOrder: 50 });
    }
  }

  let added = 0;

  for (const category of wanted) {
    const exists = await Category.exists({ $or: [{ slug: category.slug }, { nameKey: category.name.toLowerCase() }] });
    if (exists) continue;

    try {
      await Category.create({
        ...category,
        nameKey: category.name.toLowerCase(),
        status: 'active',
        approvalStatus: 'approved',
        createdByRole: 'system',
      });
      added += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }

  if (added) console.log(`🌱 Added ${added} product categories`);
}

export async function ensureMarketplaceAccounts() {
  let added = 0;

  for (const account of DEFAULT_ACCOUNTS) {
    const result = await ChartOfAccount.updateOne(
      { code: account.code },
      {
        $setOnInsert: {
          ...account,
          description: 'Default LUXORA accounting account',
          isSystem: true,
          isActive: true,
        },
      },
      { upsert: true, runValidators: true },
    );
    if (result.upsertedCount) added += 1;
  }

  if (added) console.log(`🌱 Added ${added} default accounting accounts`);
}
