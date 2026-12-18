import { getTopCategories, useCategoryTreeVersion } from '../data/categoryTree';
import { NAV_LINKS } from '../data/siteConfig';

const SHOP_MENU_LIMIT = 8;

export function useNavLinks() {
  useCategoryTreeVersion();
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