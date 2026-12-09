import { readFile } from 'node:fs/promises';
import { BLOG_CATEGORIES, MAX_LOOK_PRODUCTS } from '../data/storeOptions.js';
import { getSessionUser } from '../middleware/auth.js';
import Counter from '../models/Counter.js';
import Post from '../models/Post.js';
import { ApiError } from '../utils/ApiError.js';
import { assertValid, text } from '../utils/validate.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const IMAGE_PATH = /^(\/|https?:\/\/)\S+\.(jpe?g|png|webp|avif)$/i;
const MAX_ARTICLE_LENGTH = 50000; // characters

/**
 * Article blocks, cleaned: 'paragraph' · { heading } · { list, ordered } · { quote } · { tip }.
 * Returns null when something isn't a block.
 */
function cleanBlocks(content) {
  if (!Array.isArray(content) || content.length > 500) return null;
  const blocks = [];
  for (const block of content) {
    if (typeof block === 'string') {
      if (text(block)) blocks.push(text(block));
    } else if (block && typeof block === 'object') {
      if (typeof block.heading === 'string') blocks.push({ heading: text(block.heading) });
      else if (typeof block.quote === 'string') blocks.push({ quote: text(block.quote) });
      else if (typeof block.tip === 'string') blocks.push({ tip: text(block.tip) });
      else if (Array.isArray(block.list)) {
        const items = block.list.map(text).filter(Boolean);
        if (items.length) blocks.push(block.ordered === true ? { list: items, ordered: true } : { list: items });
      } else return null;
    } else return null;
  }
  return blocks;
}

const blockText = (block) => (typeof block === 'string' ? block : (block.heading ?? block.quote ?? block.tip ?? block.list.join(' ')));

/** Checks an article from Admin → Blog (same rules as that form). Field names match the form. */
function checkPost(raw) {
  const content = cleanBlocks(raw.content);
  const post = {
    slug: text(raw.slug),
    title: text(raw.title),
    excerpt: text(raw.excerpt),
    category: raw.category,
    author: text(raw.author),
    date: text(raw.date),
    image: text(raw.image),
    featured: raw.featured === true,
    draft: raw.draft === true,
    products: Array.isArray(raw.products) ? [...new Set(raw.products.map(Number))] : [],
    content: content ?? [],
  };
  const length = post.content.map(blockText).join(' ').length;

  const errors = {};
  if (post.title.length < 5) errors.title = 'Please enter a title (at least 5 characters).';
  else if (post.title.length > 140) errors.title = 'Keep the title under 140 characters.';
  if (!post.slug) errors.slug = 'Please enter a web address.';
  else if (!SLUG.test(post.slug) || post.slug.length > 100) errors.slug = 'Use lowercase letters, numbers and dashes only.';
  if (post.excerpt.length < 20) errors.excerpt = 'Write a short summary (at least 20 characters).';
  else if (post.excerpt.length > 240) errors.excerpt = 'Keep the summary under 240 characters.';
  if (!BLOG_CATEGORIES.includes(post.category)) errors.category = 'Please choose a category.';
  if (!post.author) errors.author = 'Please enter the author.';
  else if (post.author.length > 60) errors.author = 'Keep the author under 60 characters.';
  if (!DATE.test(post.date) || Number.isNaN(Date.parse(post.date))) errors.date = 'Choose a date.';
  if (!IMAGE_PATH.test(post.image)) errors.image = 'Enter an image path like /images/blog/my-article.jpg.';
  if (!post.products.every((id) => Number.isInteger(id) && id > 0) || post.products.length > MAX_LOOK_PRODUCTS) {
    errors.products = `Choose up to ${MAX_LOOK_PRODUCTS} products.`;
  }
  // The form counts 50 characters including marks like "## " and "- ", so the text itself may be a little shorter.
  if (!content || !content.length || length < 30) errors.body = 'Write the article (at least 50 characters).';
  else if (length > MAX_ARTICLE_LENGTH) errors.body = 'This article is too long. Please split it into two.';

  assertValid(errors);
  return post;
}

async function assertSlugFree(slug, exceptId = null) {
  if (await Post.exists({ slug, ...(exceptId && { _id: { $ne: exceptId } }) })) {
    const message = 'Another article already uses this address.';
    throw new ApiError(409, message, { slug: message });
  }
}

/** Only one article can be featured at the top of the Blog page. */
const unfeatureOthers = (post) => (post.featured ? Post.updateMany({ _id: { $ne: post._id }, featured: true }, { featured: false }) : null);

async function findPost(slug) {
  const post = await Post.findOne({ slug: text(slug) });
  if (!post) throw new ApiError(404, 'Article not found.');
  return post;
}

/* ------------------------------------------------------------------ Shop */

/** GET /api/posts — published articles, newest first. Admins also get drafts (for "Preview draft"). */
export async function listPosts(req, res) {
  const user = await getSessionUser(req);
  const filter = user?.role === 'admin' ? {} : { draft: false };
  res.json({ posts: await Post.find(filter).sort({ date: -1, _id: -1 }) });
}

/* ----------------------------------------------------------------- Admin */

/** POST /api/admin/posts */
export async function createPost(req, res) {
  const fields = checkPost(req.body);
  await assertSlugFree(fields.slug);
  const post = await Post.create(fields);
  await unfeatureOthers(post);
  res.status(201).json({ post });
}

/** PATCH /api/admin/posts/:slug — send only what changes (the changes may include a new `slug`). */
export async function updatePost(req, res) {
  const post = await findPost(req.params.slug);
  const fields = checkPost({ ...post.toJSON(), ...req.body });
  if (fields.slug !== post.slug) await assertSlugFree(fields.slug, post._id);
  post.set(fields);
  await post.save();
  await unfeatureOthers(post);
  res.json({ post });
}

/** DELETE /api/admin/posts/:slug */
export async function deletePost(req, res) {
  const post = await findPost(req.params.slug);
  await post.deleteOne();
  res.status(204).end();
}

/**
 * Adds the sample articles (src/data/samplePosts.json) the first time the server starts.
 * It never runs again, even if you later delete them.
 */
export async function addSamplePostsOnce() {
  const MARKER = 'sample-posts'; // remembered in the counters collection
  if (await Counter.exists({ _id: MARKER })) return;
  if (!(await Post.exists({}))) {
    const samples = JSON.parse(await readFile(new URL('../data/samplePosts.json', import.meta.url), 'utf8'));
    await Post.insertMany(samples);
    console.log(`🌱 Added ${samples.length} sample blog articles to the database`);
  }
  await Counter.raiseTo(MARKER, 1);
}