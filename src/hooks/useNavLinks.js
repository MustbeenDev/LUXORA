import { getTopCategories, useCategoryTreeVersion } from '../data/categoryTree';
import { NAV_LINKS } from '../data/siteConfig';

const SHOP_MENU_LIMIT = 8;

/**
 * The header links (src/data/siteConfig.js), with the Shop menu filled from the live
 * categories (Admin → Categories): "All Products" plus the main categories, each
 * opening its category page. Falls back to the fixed list when there are none.
 */
export function useNavLinks() {
  useCategoryTreeVersion(); // re-render when the categories change
  const top = getTopCategories();
  if (!top.length) return NAV_LINKS;

  return NAV_LINKS.map((link) =>
    link.id !== 'shop'
      ? link
      : {
          ...link,
          children: [
            { label: 'All Products', action: { type: 'reset' } },
            ...top.slice(0, SHOP_MENU_LIMIT).map((category) => ({
              label: category.name,
              to: `/category/${category.slug}`,
            })),
          ],
        },
  );
}