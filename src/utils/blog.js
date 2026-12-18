import { BLOG_CATEGORIES } from '../data/blogPosts';

const WORDS_PER_MINUTE = 200;
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export const sortPosts = (posts) => [...posts].sort((a, b) => b.date.localeCompare(a.date));

export const isPublished = (post) => !post.draft;

export const formatPostDate = (date) => dateFormat.format(new Date(`${date}T12:00:00`));

export const getBlogCategoryLabel = (value) =>
  BLOG_CATEGORIES.find((category) => category.value === value)?.label ?? value;

export const getBlogCategoryPath = (value) => `/blog?category=${value}`;

const blockText = (block) => {
  if (typeof block === 'string') return block;
  return block.heading ?? block.quote ?? block.tip ?? (block.list ?? []).join(' ');
};

export const getWordCount = (post) =>
  post.content.map(blockText).join(' ').split(/\s+/).filter(Boolean).length;

export const getReadTime = (post) => Math.max(1, Math.ceil(getWordCount(post) / WORDS_PER_MINUTE));

export const getPostPath = (post) => `/blog/${post.slug}`;

export const getPostBySlug = (posts, slug) => posts.find((post) => post.slug === slug) ?? null;

export const getFeaturedPost = (posts) => posts.find((post) => post.featured) ?? null;

export function getRelatedPosts(posts, post, count = 3) {
  const others = posts.filter((item) => item.slug !== post.slug);
  const sameCategory = others.filter((item) => item.category === post.category);
  const rest = others.filter((item) => item.category !== post.category);
  return [...sameCategory, ...rest].slice(0, count);
}

export function getAdjacentPosts(posts, post) {
  const index = posts.findIndex((item) => item.slug === post.slug);
  if (index === -1) return { newer: null, older: null };
  return { newer: posts[index - 1] ?? null, older: posts[index + 1] ?? null };
}

export const getPostProducts = (post, products) =>
  (post.products ?? []).map((id) => products.find((product) => product.id === id)).filter(Boolean);