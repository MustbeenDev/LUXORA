/**
 * Product categories.
 *
 *   Public    GET  /api/categories                         active + approved (shop filters, forms)
 *   Admin     GET  /api/admin/categories                   all, with creator and usage
 *             POST /api/admin/categories                   create (approved immediately)
 *             PATCH /api/admin/categories/:id              rename / describe / activate / deactivate
 *             PATCH /api/admin/categories/:id/approval     approve or reject a supplier category
 *             DELETE /api/admin/categories/:id             only when no product uses it
 *   Supplier  GET  /api/supplier/categories                usable categories + own submissions
 *             POST /api/supplier/categories                submit (pending approval)
 *             PATCH /api/supplier/categories/:id           edit own pending / rejected category
 *   Admin     GET  /api/admin/categories/:id/products      products in a category (read-only)
 *
 * Categories form a tree up to 3 levels (category → sub-category → sub-sub-category).
 * Send `parent` (a category id) to create or move a sub-category; `null` = top level.
 * New products must use the deepest level available (see assertUsableCategory).
 *
 * Which category a product is in is chosen by the Store Owner selling it (see
 * services/categoryOwnershipService.js). Admin manages the list of categories, not
 * which products are in them.
 */
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import SupplierProduct from '../models/SupplierProduct.js';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/catalog.js';
import { categoryOwnersFor } from '../services/categoryOwnershipService.js';
import { text } from '../utils/validate.js';
import { escapeRegex, getMarketplaceSettings } from '../services/marketplaceService.js';
import {
  CATEGORY_ICONS,
  MAX_CATEGORY_DEPTH,
  heightOf,
  indexCategories,
  isLive,
  isLiveInTree,
  levelOf,
  loadCategoryIndex,
  nameKeyFor,
  pathOf,
  subtreeOf,
  uniqueChildSlug,
} from '../services/categoryTreeService.js';

const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} &'’,.()/-]*$/u;

function checkCategoryInput(body = {}, { partial = false } = {}) {
  const fields = {};
  const errors = {};

  if (!partial || body.name !== undefined) {
    const name = text(body.name).replace(/\s+/g, ' ');
    if (name.length < 2) errors.name = 'Please enter a category name (at least 2 characters).';
    else if (name.length > 60) errors.name = 'Please use 60 characters or fewer.';
    else if (!NAME_PATTERN.test(name)) errors.name = 'Use letters, numbers, spaces and simple punctuation only.';
    else if (!slugify(name)) errors.name = 'Please include letters or numbers in the name.';
    fields.name = name;
  }

  if (!partial || body.description !== undefined) {
    const description = text(body.description);
    if (description.length > 300) errors.description = 'Please keep the description under 300 characters.';
    fields.description = description;
  }

  if (body.status !== undefined) {
    if (!['active', 'inactive'].includes(body.status)) errors.status = 'Status must be active or inactive.';
    fields.status = body.status;
  }

  if (body.icon !== undefined) {
    const icon = text(body.icon);
    if (icon && !CATEGORY_ICONS.includes(icon)) errors.icon = 'Please choose an icon from the list.';
    fields.icon = icon;
  }

  if (body.sortOrder !== undefined) {
    const sortOrder = Number(body.sortOrder);
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) errors.sortOrder = 'Enter a whole number from 0 to 9999.';
    fields.sortOrder = sortOrder;
  }

  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);
  return fields;
}

async function assertUnique({ name, slug, parentId = null }, exceptId = null) {
  const exclude = exceptId ? { _id: { $ne: exceptId } } : {};

  if (name && (await Category.exists({ ...exclude, nameKey: nameKeyFor(name, parentId) }))) {
    const message = parentId
      ? 'This category already has a sub-category with this name.'
      : 'A category with this name already exists.';
    throw new ApiError(409, message, { name: message });
  }

  if (slug && (await Category.exists({ ...exclude, slug }))) {
    throw new ApiError(409, 'A category with a very similar name already exists.', {
      name: 'A category with a very similar name already exists.',
    });
  }
}

async function findCategory(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Category not found.');
  const category = await Category.findById(id);
  if (!category) throw new ApiError(404, 'Category not found.');
  return category;
}

/**
 * Checks the parent sent for a new or moved category and returns it (or null for
 * top level). `extraHeight` = levels the category already has below it (moving).
 * `allowPendingOf` lets a supplier put a sub-category under their own pending one.
 */
async function resolveParent(rawParent, { index, selfId = null, extraHeight = 1, allowPendingOf = null } = {}) {
  if (rawParent === undefined || rawParent === null || rawParent === '') return null;

  const parentId = String(rawParent);
  const parent = mongoose.isValidObjectId(parentId) ? index.byId.get(parentId) : null;
  if (!parent) {
    throw new ApiError(400, 'Please choose a parent category from the list.', { parent: 'Please choose a parent category from the list.' });
  }

  const ownPending = allowPendingOf && String(parent.supplier || '') === String(allowPendingOf) && parent.approvalStatus === 'pending';
  if (parent.approvalStatus !== 'approved' && !ownPending) {
    throw new ApiError(400, 'The parent category must be approved first.', { parent: 'The parent category must be approved first.' });
  }

  if (selfId) {
    const below = subtreeOf(index.byId.get(String(selfId)), index.children).map((item) => String(item._id));
    if (below.includes(String(parent._id))) {
      throw new ApiError(400, 'A category can’t be placed inside itself or its own sub-categories.', {
        parent: 'A category can’t be placed inside itself or its own sub-categories.',
      });
    }
  }

  if (levelOf(parent, index.byId) + extraHeight > MAX_CATEGORY_DEPTH) {
    throw new ApiError(400, `Categories can be at most ${MAX_CATEGORY_DEPTH} levels deep.`, {
      parent: `Categories can be at most ${MAX_CATEGORY_DEPTH} levels deep (category → sub-category → sub-sub-category).`,
    });
  }

  return parent;
}

const pathLabel = (category, byId) => pathOf(category, byId).map((item) => item.name).join(' › ');

async function usageCounts(slugs) {
  const [productCounts, supplyCounts] = await Promise.all([
    Product.aggregate([{ $match: { category: { $in: slugs } } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
    SupplierProduct.aggregate([{ $match: { category: { $in: slugs } } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const products = new Map(productCounts.map((row) => [row._id, row.n]));
  const supply = new Map(supplyCounts.map((row) => [row._id, row.n]));
  return { products, supply };
}

function creatorLabel(category) {
  if (category.createdByRole === 'system') return 'LUXORA (default)';
  if (category.createdByRole === 'supplier') {
    return category.supplier?.companyName || category.supplier?.name || 'Supplier';
  }
  const user = category.createdBy;
  return user ? [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Admin' : 'Admin';
}

/** Saves with a friendly message if a simultaneous request took the same name. */
async function saveCategory(category) {
  try {
    await category.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'A category with this name already exists.', { name: 'A category with this name already exists.' });
    }
    throw error;
  }
}

/* --------------------------------- Public --------------------------------- */

/**
 * GET /api/categories — the live category tree as a flat list (shop menus, filters,
 * forms). A sub-category only shows when all its parents are live too.
 */
export async function listPublicCategories(_req, res) {
  const { categories, byId } = await loadCategoryIndex({ status: 'active', approvalStatus: 'approved' });

  const live = categories
    .filter((category) => isLiveInTree(category, byId))
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100) || a.name.localeCompare(b.name));

  res.set('Cache-Control', 'no-store');
  res.json({
    categories: live.map((category) => {
      const parent = category.parent ? byId.get(String(category.parent)) : null;
      return {
        id: String(category._id),
        name: category.name,
        slug: category.slug,
        description: category.description,
        icon: category.icon || '',
        sortOrder: category.sortOrder ?? 100,
        parentId: parent ? String(parent._id) : null,
        parentSlug: parent ? parent.slug : null,
        level: levelOf(category, byId),
      };
    }),
  });
}

/**
 * Throws unless `slug` is a live category (it and its parents active + approved).
 * An unchanged existing value is always allowed. With `requireLeaf` (the default),
 * a category that has live sub-categories is refused: pick the deepest level.
 */
export async function assertUsableCategory(slug, currentSlug = null, { requireLeaf = true } = {}) {
  const value = text(slug);
  if (!value) {
    throw new ApiError(400, 'Please choose a category.', { category: 'Please choose a category.' });
  }
  if (currentSlug && value === currentSlug) return;

  const { bySlug, byId, children } = await loadCategoryIndex();
  const category = bySlug.get(value);
  if (!category || !isLiveInTree(category, byId)) {
    throw new ApiError(400, 'Please choose an active, approved category.', { category: 'Please choose an active, approved category.' });
  }

  if (requireLeaf) {
    const liveKids = (children.get(String(category._id)) || []).filter(isLive);
    if (liveKids.length) {
      const message = `Please choose a sub-category of “${category.name}”.`;
      throw new ApiError(400, message, { category: message });
    }
  }
}

/* ---------------------------------- Admin --------------------------------- */

/** GET /api/admin/categories?approval=&status=&search=&source= */
export async function adminListCategories(req, res) {
  const filter = {};
  if (['approved', 'pending', 'rejected'].includes(req.query.approval)) filter.approvalStatus = req.query.approval;
  if (['active', 'inactive'].includes(req.query.status)) filter.status = req.query.status;
  if (['system', 'admin', 'supplier'].includes(req.query.source)) filter.createdByRole = req.query.source;
  if (text(req.query.search)) {
    const term = escapeRegex(text(req.query.search).slice(0, 60));
    filter.$or = [{ name: { $regex: term, $options: 'i' } }, { slug: { $regex: term, $options: 'i' } }];
  }

  const [categories, counts] = await Promise.all([
    Category.find(filter)
      .sort({ approvalStatus: -1, sortOrder: 1, name: 1 })
      .populate('createdBy', 'firstName lastName email')
      .populate('supplier', 'name companyName')
      .lean(),
    Category.aggregate([{ $group: { _id: '$approvalStatus', n: { $sum: 1 } } }]),
  ]);

  const usage = await usageCounts(categories.map((category) => category.slug));
  const tree = await loadCategoryIndex();

  res.json({
    categories: categories.map((category) => {
      const node = tree.byId.get(String(category._id)) || category;
      const below = subtreeOf(node, tree.children);
      return {
      id: String(category._id),
      name: category.name,
      slug: category.slug,
      description: category.description,
      icon: category.icon || '',
      parentId: category.parent ? String(category.parent) : null,
      level: levelOf(node, tree.byId),
      path: pathLabel(node, tree.byId),
      childCount: (tree.children.get(String(category._id)) || []).length,
      // Can another level be added below it?
      canHaveChildren: levelOf(node, tree.byId) < MAX_CATEGORY_DEPTH,
      liveInShop: isLiveInTree(node, tree.byId),
      subtreeSlugs: below.map((item) => item.slug),
      status: category.status,
      approvalStatus: category.approvalStatus,
      rejectionReason: category.rejectionReason,
      createdByRole: category.createdByRole,
      createdByLabel: creatorLabel(category),
      supplierId: category.supplier?._id ? String(category.supplier._id) : null,
      sortOrder: category.sortOrder,
      productCount: usage.products.get(category.slug) || 0,
      supplierProductCount: usage.supply.get(category.slug) || 0,
      createdAt: category.createdAt,
      reviewedAt: category.reviewedAt,
      };
    }),
    icons: CATEGORY_ICONS,
    maxDepth: MAX_CATEGORY_DEPTH,
    counts: {
      total: counts.reduce((sum, row) => sum + row.n, 0),
      ...Object.fromEntries(counts.map((row) => [row._id, row.n])),
    },
  });
}

/** POST /api/admin/categories */
export async function adminCreateCategory(req, res) {
  const fields = checkCategoryInput(req.body);
  const index = await loadCategoryIndex();
  const parent = await resolveParent(req.body.parent, { index });
  const parentId = parent ? String(parent._id) : null;

  // Top level keeps the old rule (slug from the name); sub-categories get a free slug.
  const slug = parent ? null : slugify(fields.name);
  await assertUnique({ name: fields.name, slug, parentId });

  const category = new Category({
    ...fields,
    slug: parent ? await uniqueChildSlug(fields.name, parent.slug) : slug,
    parent: parent ? parent._id : null,
    nameKey: nameKeyFor(fields.name, parentId),
    status: fields.status || 'active',
    approvalStatus: 'approved',
    createdByRole: 'admin',
    createdBy: req.user._id,
    reviewedBy: req.user._id,
    reviewedAt: new Date(),
  });

  await saveCategory(category);
  res.status(201).json({ category, message: parent ? `Sub-category created under “${parent.name}”.` : 'Category created.' });
}

/** PATCH /api/admin/categories/:id — the slug never changes, so products keep their category. */
export async function adminUpdateCategory(req, res) {
  const category = await findCategory(req.params.id);
  const fields = checkCategoryInput(req.body, { partial: true });

  // Move to another parent (or to the top level with parent: null).
  let parentId = category.parent ? String(category.parent) : null;
  if (req.body.parent !== undefined) {
    const index = await loadCategoryIndex();
    const height = heightOf(index.byId.get(String(category._id)), index.children);
    const parent = await resolveParent(req.body.parent, { index, selfId: category._id, extraHeight: height });
    parentId = parent ? String(parent._id) : null;
  }

  const name = fields.name !== undefined ? fields.name : category.name;
  const nameKey = nameKeyFor(name, parentId);
  if (nameKey !== category.nameKey) {
    await assertUnique({ name, parentId }, category._id);
    category.name = name;
    category.nameKey = nameKey;
  }
  category.parent = parentId;
  if (fields.icon !== undefined) category.icon = fields.icon;
  if (fields.description !== undefined) category.description = fields.description;
  if (fields.sortOrder !== undefined) category.sortOrder = fields.sortOrder;
  if (fields.status !== undefined) category.status = fields.status;

  await saveCategory(category);
  res.json({ category, message: 'Category updated.' });
}

/** PATCH /api/admin/categories/:id/approval  { approvalStatus: 'approved' | 'rejected', reason? } */
export async function adminReviewCategory(req, res) {
  const category = await findCategory(req.params.id);
  const decision = req.body.approvalStatus;
  const reason = text(req.body.reason).slice(0, 300);

  if (!['approved', 'rejected'].includes(decision)) {
    throw new ApiError(400, 'Choose approve or reject.');
  }
  if (decision === 'rejected' && !reason) {
    throw new ApiError(400, 'Please give the supplier a reason for the rejection.', { reason: 'Please enter a reason.' });
  }

  category.approvalStatus = decision;
  category.rejectionReason = decision === 'rejected' ? reason : '';
  category.reviewedBy = req.user._id;
  category.reviewedAt = new Date();
  await saveCategory(category);

  res.json({ category, message: decision === 'approved' ? 'Category approved.' : 'Category rejected.' });
}

/** DELETE /api/admin/categories/:id */
export async function adminDeleteCategory(req, res) {
  const category = await findCategory(req.params.id);

  const subCategories = await Category.countDocuments({ parent: category._id });
  if (subCategories) {
    throw new ApiError(409, `This category has ${subCategories} sub-categor${subCategories === 1 ? 'y' : 'ies'}. Delete or move them first.`);
  }

  const [products, supplyProducts] = await Promise.all([
    Product.countDocuments({ category: category.slug }),
    SupplierProduct.countDocuments({ category: category.slug }),
  ]);

  if (products || supplyProducts) {
    throw new ApiError(
      409,
      `This category is used by ${products} catalog product(s) and ${supplyProducts} supplier product(s). Deactivate it instead, or move those products first.`,
    );
  }

  await category.deleteOne();
  res.status(204).end();
}

/* --------------------------------- Supplier -------------------------------- */

/** GET /api/supplier/categories — everything a supplier can pick, plus their own submissions. */
export async function supplierListCategories(req, res) {
  const supplierId = req.supplier._id;

  const categories = await Category.find({
    $or: [
      { status: 'active', approvalStatus: 'approved' },
      { supplier: supplierId },
    ],
  })
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const { byId } = indexCategories(categories);
  const visible = categories.filter((category) => !category.parent || byId.has(String(category.parent)));
  const kidsOf = new Map();
  for (const category of visible) {
    if (category.parent) kidsOf.set(String(category.parent), (kidsOf.get(String(category.parent)) || 0) + 1);
  }

  res.json({
    maxDepth: MAX_CATEGORY_DEPTH,
    categories: visible.map((category) => {
      const own = String(category.supplier || '') === String(supplierId);
      const level = levelOf(category, byId);
      return {
        id: String(category._id),
        name: category.name,
        slug: category.slug,
        parentId: category.parent ? String(category.parent) : null,
        level,
        path: pathLabel(category, byId),
        hasChildren: (kidsOf.get(String(category._id)) || 0) > 0,
        canHaveChildren: level < MAX_CATEGORY_DEPTH && (category.approvalStatus === 'approved' || (own && category.approvalStatus === 'pending')),
        description: category.description,
        status: category.status,
        approvalStatus: category.approvalStatus,
        rejectionReason: own ? category.rejectionReason : '',
        mine: own,
        // Own pending categories may be used for supply products while they wait.
        usable: category.status === 'active' && (category.approvalStatus === 'approved' || (own && category.approvalStatus === 'pending')),
        canEdit: own && ['pending', 'rejected'].includes(category.approvalStatus),
      };
    }),
  });
}

/** POST /api/supplier/categories */
export async function supplierCreateCategory(req, res) {
  const fields = checkCategoryInput({ name: req.body.name, description: req.body.description });
  const index = await loadCategoryIndex({ status: 'active', $or: [{ approvalStatus: 'approved' }, { supplier: req.supplier._id }] });
  const parent = await resolveParent(req.body.parent, { index, allowPendingOf: req.supplier._id });
  const parentId = parent ? String(parent._id) : null;
  const slug = parent ? null : slugify(fields.name);
  await assertUnique({ name: fields.name, slug, parentId });

  const { requireCategoryApproval } = await getMarketplaceSettings();

  const category = new Category({
    ...fields,
    slug: parent ? await uniqueChildSlug(fields.name, parent.slug) : slug,
    parent: parent ? parent._id : null,
    nameKey: nameKeyFor(fields.name, parentId),
    status: 'active',
    approvalStatus: requireCategoryApproval ? 'pending' : 'approved',
    createdByRole: 'supplier',
    createdBy: req.user._id,
    supplier: req.supplier._id,
  });

  await saveCategory(category);
  res.status(201).json({
    category,
    message: requireCategoryApproval
      ? 'Category submitted. LUXORA will review it shortly.'
      : 'Category created.',
  });
}

/** PATCH /api/supplier/categories/:id — own pending or rejected categories only. */
export async function supplierUpdateCategory(req, res) {
  const category = await findCategory(req.params.id);

  if (String(category.supplier || '') !== String(req.supplier._id)) {
    // Don't reveal whether another supplier's category exists.
    throw new ApiError(404, 'Category not found.');
  }

  if (!['pending', 'rejected'].includes(category.approvalStatus)) {
    throw new ApiError(403, 'Approved categories are managed by LUXORA. Please contact support to change it.');
  }

  const fields = checkCategoryInput({ name: req.body.name ?? category.name, description: req.body.description ?? category.description });

  const parentId = category.parent ? String(category.parent) : null;
  if (nameKeyFor(fields.name, parentId) !== category.nameKey) {
    const inUse = (await SupplierProduct.exists({ category: category.slug })) || (await Category.exists({ parent: category._id }));
    const slug = inUse ? null : parentId ? null : slugify(fields.name);
    await assertUnique({ name: fields.name, slug, parentId }, category._id);
    category.name = fields.name;
    category.nameKey = nameKeyFor(fields.name, parentId);
    if (!inUse) {
      const parent = parentId ? await Category.findById(parentId).select('slug').lean() : null;
      category.slug = parent ? await uniqueChildSlug(fields.name, parent.slug) : slugify(fields.name);
    }
  }

  category.description = fields.description;
  const { requireCategoryApproval } = await getMarketplaceSettings();
  category.approvalStatus = requireCategoryApproval ? 'pending' : 'approved';
  category.rejectionReason = '';
  await saveCategory(category);

  res.json({ category, message: 'Category updated and sent for review.' });
}

/* ------------------------- Admin: products in a category ------------------------ */

/** Adds `chosenBy` (the store that decides the product's category, or null). */
async function withChosenBy(products) {
  const owners = await categoryOwnersFor(products.map((product) => product._id));
  const ownerIds = [...new Set([...owners.values()].filter(Boolean))];
  const users = ownerIds.length
    ? await mongoose.model('User').find({ _id: { $in: ownerIds } }).select('firstName lastName store.name').lean()
    : [];
  const names = new Map(users.map((user) => [
    String(user._id),
    user.store?.name || [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Store Owner',
  ]));

  return products.map(({ _id, ...product }) => {
    const owner = owners.get(String(_id));
    return { ...product, chosenBy: owner ? names.get(owner) || 'Store Owner' : null };
  });
}

/**
 * GET /api/admin/categories/:id/products
 * Read-only: the catalog products in this category (with the store that chose it, if
 * any) and the supplier products that use it.
 */
export async function adminCategoryProducts(req, res) {
  const category = await findCategory(req.params.id);

  // Products in this category and in its sub-categories.
  const tree = await loadCategoryIndex();
  const below = subtreeOf(tree.byId.get(String(category._id)) || category, tree.children);
  const slugs = below.map((item) => item.slug);
  const nameOf = new Map(below.map((item) => [item.slug, item.name]));

  const [products, supplierProducts] = await Promise.all([
    Product.find({ category: { $in: slugs } })
      .select('id name image price stockQuantity inStock category')
      .sort({ name: 1 })
      .limit(2000)
      .lean(),
    SupplierProduct.find({ category: { $in: slugs } })
      .select('name sku status supplier')
      .populate('supplier', 'name companyName')
      .sort({ name: 1 })
      .limit(500)
      .lean(),
  ]);

  res.json({
    category: {
      id: String(category._id),
      name: category.name,
      slug: category.slug,
      status: category.status,
      approvalStatus: category.approvalStatus,
    },
    products: (await withChosenBy(products)).map((product) => ({
      ...product,
      categoryName: nameOf.get(product.category) || product.category,
      inSubCategory: product.category !== category.slug,
    })),
    subCategories: (tree.children.get(String(category._id)) || []).map((item) => ({ id: String(item._id), name: item.name, slug: item.slug })),
    supplierProducts: supplierProducts.map((product) => ({
      id: String(product._id),
      name: product.name,
      sku: product.sku,
      status: product.status,
      supplierName: product.supplier?.companyName || product.supplier?.name || 'Supplier',
    })),
  });
}