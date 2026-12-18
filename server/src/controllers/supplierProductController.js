/**
 * Supplier products (a Supplier's supply listings).
 *
 *   Supplier     GET    /api/supplier/products               own products (search, status, pagination)
 *                POST   /api/supplier/products               add (pending review)
 *                GET    /api/supplier/products/:id           own product
 *                PATCH  /api/supplier/products/:id           edit own product
 *                PATCH  /api/supplier/products/:id/stock     set available quantity (safe against races)
 *                PATCH  /api/supplier/products/:id/status    deactivate / reactivate an approved product
 *   Admin        GET    /api/admin/supplier-products         all suppliers' products
 *                PATCH  /api/admin/supplier-products/:id/review   approve (link or create catalog product) / reject
 *   Store Owner  GET    /api/seller/supply-catalog           approved, catalog-linked products in stock
 */
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Counter from '../models/Counter.js';
import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import SupplierProduct from '../models/SupplierProduct.js';
import { ApiError } from '../utils/ApiError.js';
import { checkProduct, slugify } from '../utils/catalog.js';
import { text } from '../utils/validate.js';
import { escapeRegex } from '../services/marketplaceService.js';
import { assertUsableCategory } from './categoryController.js';

const IMAGE_PATH = /^(\/|https?:\/\/)\S+\.(jpe?g|png|webp|avif)(\?\S*)?$/i;
const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const roundMoney = (value) => Math.round(Number(value) * 100) / 100;

function pageParams(query, defaultLimit = 20) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

/** Categories a supplier may use: active+approved, or their own active pending ones. */
async function assertSupplierCategory(slug, supplierId) {
  const value = text(slug);
  if (!value) throw new ApiError(400, 'Please choose a category.', { category: 'Please choose a category.' });

  const category = await Category.findOne({
    slug: value,
    status: 'active',
    $or: [{ approvalStatus: 'approved' }, { approvalStatus: 'pending', supplier: supplierId }],
  }).lean();

  if (!category) {
    throw new ApiError(400, 'Please choose an available category.', { category: 'Please choose an available category.' });
  }

  // Use the deepest level: a category with sub-categories the supplier can use is refused.
  const usableChild = await Category.exists({
    parent: category._id,
    status: 'active',
    $or: [{ approvalStatus: 'approved' }, { approvalStatus: 'pending', supplier: supplierId }],
  });
  if (usableChild) {
    const message = `Please choose a sub-category of “${category.name}”.`;
    throw new ApiError(400, message, { category: message });
  }

  return category;
}

function checkSupplyInput(body = {}, current = null) {
  const pick = (key, fallback) => (body[key] !== undefined ? body[key] : fallback);
  const fields = {
    name: text(pick('name', current?.name)),
    sku: text(pick('sku', current?.sku)).toUpperCase(),
    description: text(pick('description', current?.description ?? '')),
    category: text(pick('category', current?.category)),
    images: pick('images', current?.images ?? []),
    unitPrice: Number(pick('unitPrice', current?.unitPrice)),
    availableQuantity: Number(pick('availableQuantity', current?.availableQuantity ?? 0)),
    minOrderQuantity: Number(pick('minOrderQuantity', current?.minOrderQuantity ?? 1)),
  };

  const errors = {};
  if (fields.name.length < 2) errors.name = 'Please enter the product name.';
  else if (fields.name.length > 120) errors.name = 'Please use 120 characters or fewer.';
  if (!fields.sku) errors.sku = 'Please enter a SKU.';
  else if (fields.sku.length > 60 || !SKU_PATTERN.test(fields.sku)) errors.sku = 'Use letters, numbers, dots, dashes or underscores (60 max).';
  if (fields.description.length > 2000) errors.description = 'Please keep the description under 2,000 characters.';
  if (!fields.category) errors.category = 'Please choose a category.';

  if (!Array.isArray(fields.images)) errors.images = 'Images must be a list of image addresses.';
  else {
    fields.images = [...new Set(fields.images.map(text).filter(Boolean))];
    if (fields.images.length > 6) errors.images = 'Add up to 6 images.';
    else if (fields.images.some((image) => !IMAGE_PATH.test(image) || image.length > 500)) {
      errors.images = 'Use image addresses like /images/product.jpg or https://…/photo.jpg.';
    }
  }

  if (!Number.isFinite(fields.unitPrice) || fields.unitPrice <= 0 || fields.unitPrice > 100000) {
    errors.unitPrice = 'Enter a supply price greater than 0 (up to 100,000).';
  }
  if (!Number.isInteger(fields.availableQuantity) || fields.availableQuantity < 0 || fields.availableQuantity > 1000000) {
    errors.availableQuantity = 'Enter a whole quantity from 0 to 1,000,000.';
  }
  if (!Number.isInteger(fields.minOrderQuantity) || fields.minOrderQuantity < 1 || fields.minOrderQuantity > 10000) {
    errors.minOrderQuantity = 'Enter a whole minimum order quantity from 1 to 10,000.';
  }

  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);

  fields.unitPrice = roundMoney(fields.unitPrice);
  return fields;
}

async function ownProduct(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Product not found.');
  const product = await SupplierProduct.findOne({ _id: req.params.id, supplier: req.supplier._id });
  if (!product) throw new ApiError(404, 'Product not found.');
  return product;
}

async function withCategoryStatus(products) {
  const slugs = [...new Set(products.map((product) => product.category))];
  const categories = await Category.find({ slug: { $in: slugs } }).select('slug name status approvalStatus').lean();
  const bySlug = new Map(categories.map((category) => [category.slug, category]));

  return products.map((product) => {
    const category = bySlug.get(product.category);
    return {
      ...product,
      id: String(product._id),
      categoryName: category?.name || product.category,
      categoryStatus: category ? (category.approvalStatus === 'approved' ? category.status : category.approvalStatus) : 'missing',
    };
  });
}

async function saveWithSkuCheck(doc) {
  try {
    await doc.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'You already have a product with this SKU.', { sku: 'You already have a product with this SKU.' });
    }
    throw error;
  }
}

/* -------------------------------- Supplier -------------------------------- */

/** GET /api/supplier/products?search=&status=&category=&page=&limit= */
export async function supplierListProducts(req, res) {
  const { page, limit, skip } = pageParams(req.query);
  const filter = { supplier: req.supplier._id };

  if (['pending', 'approved', 'rejected', 'inactive'].includes(req.query.status)) filter.status = req.query.status;
  if (text(req.query.category)) filter.category = text(req.query.category);
  if (text(req.query.search)) {
    const term = escapeRegex(text(req.query.search).slice(0, 60));
    filter.$or = [{ name: { $regex: term, $options: 'i' } }, { sku: { $regex: term, $options: 'i' } }];
  }

  const [products, total, counts] = await Promise.all([
    SupplierProduct.find(filter)
      .populate('catalogProduct', 'id name slug image')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SupplierProduct.countDocuments(filter),
    SupplierProduct.aggregate([
      { $match: { supplier: req.supplier._id } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    products: await withCategoryStatus(products),
    counts: Object.fromEntries(counts.map((row) => [row._id, row.n])),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

/** GET /api/supplier/products/:id */
export async function supplierGetProduct(req, res) {
  const product = await ownProduct(req);
  await product.populate('catalogProduct', 'id name slug image');
  const [result] = await withCategoryStatus([product.toObject()]);
  res.json({ product: result });
}

/** POST /api/supplier/products */
export async function supplierCreateProduct(req, res) {
  const fields = checkSupplyInput(req.body);
  const category = await assertSupplierCategory(fields.category, req.supplier._id);

  const product = new SupplierProduct({
    ...fields,
    categoryRef: category._id,
    supplier: req.supplier._id,
    status: 'pending',
  });

  await saveWithSkuCheck(product);
  res.status(201).json({ product, message: 'Product submitted for LUXORA review.' });
}

/** PATCH /api/supplier/products/:id — name, category or description changes go back to review. */
export async function supplierUpdateProduct(req, res) {
  const product = await ownProduct(req);
  const { availableQuantity: _ignored, ...body } = req.body || {};
  const fields = checkSupplyInput(body, product.toObject());

  let category = null;
  if (fields.category !== product.category) {
    category = await assertSupplierCategory(fields.category, req.supplier._id);
  }

  const needsReview =
    product.status === 'approved' &&
    (fields.name !== product.name ||
      fields.category !== product.category ||
      fields.description !== product.description);

  product.name = fields.name;
  product.sku = fields.sku;
  product.description = fields.description;
  product.category = fields.category;
  if (category) product.categoryRef = category._id;
  product.images = fields.images;
  product.unitPrice = fields.unitPrice;
  product.minOrderQuantity = fields.minOrderQuantity;

  if (needsReview || product.status === 'rejected') {
    product.status = 'pending';
    product.reviewNote = '';
  }

  await saveWithSkuCheck(product);

  res.json({
    product,
    message: product.status === 'pending' ? 'Changes saved and sent for review.' : 'Product updated.',
  });
}

/** PATCH /api/supplier/products/:id/stock  { availableQuantity, expectedQuantity? } */
export async function supplierSetStock(req, res) {
  const product = await ownProduct(req);
  const target = Number(req.body.availableQuantity);

  if (!Number.isInteger(target) || target < 0 || target > 1000000) {
    throw new ApiError(400, 'Enter a whole quantity from 0 to 1,000,000.', { availableQuantity: 'Invalid quantity.' });
  }

  const expected = req.body.expectedQuantity !== undefined ? Number(req.body.expectedQuantity) : product.availableQuantity;

  // Only applies if nobody (e.g. a Store Owner purchase) changed the quantity meanwhile.
  const updated = await SupplierProduct.findOneAndUpdate(
    { _id: product._id, supplier: req.supplier._id, availableQuantity: expected },
    { $set: { availableQuantity: target } },
    { new: true },
  );

  if (!updated) {
    throw new ApiError(409, 'The quantity changed while you were editing (a new order may have arrived). Please refresh and try again.');
  }

  res.json({ product: updated, message: 'Available quantity updated.' });
}

/** PATCH /api/supplier/products/:id/status  { status: 'inactive' | 'approved' } */
export async function supplierSetStatus(req, res) {
  const product = await ownProduct(req);
  const status = req.body.status;

  if (status === 'inactive' && product.status === 'approved') {
    product.status = 'inactive';
  } else if (['approved', 'active'].includes(status) && product.status === 'inactive') {
    product.status = 'approved';
  } else {
    throw new ApiError(400, 'Only approved products can be deactivated, and only deactivated products can be reactivated.');
  }

  await product.save();
  res.json({ product, message: product.status === 'inactive' ? 'Product deactivated.' : 'Product reactivated.' });
}

/* ---------------------------------- Admin --------------------------------- */

/** GET /api/admin/supplier-products?status=&supplier=&search=&page= */
export async function adminListSupplierProducts(req, res) {
  const { page, limit, skip } = pageParams(req.query, 25);
  const filter = {};

  if (['pending', 'approved', 'rejected', 'inactive'].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.supplier) {
    if (!mongoose.isValidObjectId(req.query.supplier)) throw new ApiError(400, 'Invalid supplier ID.');
    filter.supplier = req.query.supplier;
  }
  if (text(req.query.search)) {
    const term = escapeRegex(text(req.query.search).slice(0, 60));
    filter.$or = [{ name: { $regex: term, $options: 'i' } }, { sku: { $regex: term, $options: 'i' } }];
  }

  const [products, total, counts] = await Promise.all([
    SupplierProduct.find(filter)
      .populate('supplier', 'name companyName status')
      .populate('catalogProduct', 'id name slug image price')
      .sort({ status: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SupplierProduct.countDocuments(filter),
    SupplierProduct.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);

  res.json({
    products: await withCategoryStatus(products),
    counts: {
      total: counts.reduce((sum, row) => sum + row.n, 0),
      ...Object.fromEntries(counts.map((row) => [row._id, row.n])),
    },
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

/**
 * PATCH /api/admin/supplier-products/:id/review
 *   { decision: 'approve', catalogProductId?: number }              link to an existing catalog product
 *   { decision: 'approve', createCatalogProduct: { price, color, materials, finishes, image? } }
 *   { decision: 'reject', note }
 */
export async function adminReviewSupplierProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Product not found.');
  const supplyProduct = await SupplierProduct.findById(req.params.id);
  if (!supplyProduct) throw new ApiError(404, 'Product not found.');

  const decision = req.body.decision;
  const note = text(req.body.note).slice(0, 300);

  if (decision === 'reject') {
    if (!note) throw new ApiError(400, 'Please give the supplier a reason.', { note: 'Please enter a reason.' });
    supplyProduct.status = 'rejected';
    supplyProduct.reviewNote = note;
    supplyProduct.reviewedBy = req.user._id;
    supplyProduct.reviewedAt = new Date();
    await supplyProduct.save();
    return res.json({ product: supplyProduct, message: 'Supplier product rejected.' });
  }

  if (decision !== 'approve') throw new ApiError(400, 'Choose approve or reject.');

  let catalogProduct = null;

  if (req.body.catalogProductId !== undefined && req.body.catalogProductId !== null && req.body.catalogProductId !== '') {
    const numericId = Number(req.body.catalogProductId);
    catalogProduct = Number.isInteger(numericId) ? await Product.findOne({ id: numericId }) : null;
    if (!catalogProduct) throw new ApiError(404, 'Catalog product not found.', { catalogProductId: 'Catalog product not found.' });
  } else if (req.body.createCatalogProduct) {
    const extra = req.body.createCatalogProduct || {};
    // The supplier chose this category earlier; sub-categories added since don't block approval.
    await assertUsableCategory(supplyProduct.category, null, { requireLeaf: false });

    const fields = checkProduct({
      name: supplyProduct.name,
      description:
        text(extra.description) ||
        (supplyProduct.description.length >= 10
          ? supplyProduct.description
          : `${supplyProduct.name}, available from LUXORA marketplace sellers.`),
      price: extra.price,
      image: extra.image || supplyProduct.images[0],
      category: supplyProduct.category,
      color: extra.color,
      materials: extra.materials,
      finishes: extra.finishes || (extra.color ? [extra.color] : []),
      badge: null,
      stockQuantity: 0, // the platform holds no stock; Store Owners list it
      dateAdded: undefined,
    });

    const slug = slugify(fields.name);
    if (await Product.exists({ slug })) {
      throw new ApiError(409, 'A catalog product with this name already exists. Link to it instead of creating a duplicate.', {
        catalogProductId: 'A catalog product with this name already exists.',
      });
    }

    fields.salesRank = (await Product.countDocuments()) + 1;
    catalogProduct = await Product.create({ ...fields, slug, id: await Counter.next('product') });
  } else if (supplyProduct.catalogProduct) {
    catalogProduct = await Product.findById(supplyProduct.catalogProduct);
  }

  supplyProduct.status = 'approved';
  supplyProduct.reviewNote = note;
  supplyProduct.reviewedBy = req.user._id;
  supplyProduct.reviewedAt = new Date();
  if (catalogProduct) supplyProduct.catalogProduct = catalogProduct._id;
  await supplyProduct.save();

  res.json({
    product: supplyProduct,
    catalogProduct: catalogProduct ? { id: catalogProduct.id, name: catalogProduct.name, slug: catalogProduct.slug } : null,
    message: catalogProduct
      ? `Approved and linked to catalog product “${catalogProduct.name}”.`
      : 'Approved. Link it to a catalog product so Store Owners can buy it.',
  });
}

/* ------------------------------- Store Owner ------------------------------- */

/** GET /api/seller/supply-catalog?search=&category=&page= */
export async function sellerSupplyCatalog(req, res) {
  const { page, limit, skip } = pageParams(req.query, 24);

  const activeSuppliers = await Supplier.find({ status: 'active' }).distinct('_id');
  const filter = {
    status: 'approved',
    catalogProduct: { $ne: null },
    availableQuantity: { $gt: 0 },
    supplier: { $in: activeSuppliers },
  };

  if (text(req.query.category)) filter.category = text(req.query.category);
  if (text(req.query.search)) {
    const term = escapeRegex(text(req.query.search).slice(0, 60));
    filter.$or = [{ name: { $regex: term, $options: 'i' } }, { sku: { $regex: term, $options: 'i' } }];
  }

  const [products, total] = await Promise.all([
    SupplierProduct.find(filter)
      .populate('supplier', 'name companyName city country')
      .populate('catalogProduct', 'id name slug image')
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SupplierProduct.countDocuments(filter),
  ]);

  res.json({
    products: (await withCategoryStatus(products)).map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      description: product.description,
      image: product.images?.[0] || product.catalogProduct?.image || '',
      category: product.category,
      categoryName: product.categoryName,
      unitPrice: product.unitPrice,
      availableQuantity: product.availableQuantity,
      minOrderQuantity: product.minOrderQuantity,
      supplier: {
        id: String(product.supplier?._id || ''),
        name: product.supplier?.companyName || product.supplier?.name || 'Supplier',
        city: product.supplier?.city || '',
        country: product.supplier?.country || '',
      },
      catalogProduct: product.catalogProduct
        ? { id: product.catalogProduct.id, name: product.catalogProduct.name, slug: product.catalogProduct.slug }
        : null,
    })),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}