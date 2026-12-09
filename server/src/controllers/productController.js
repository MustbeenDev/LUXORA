import { readFile } from 'node:fs/promises';
import Counter from '../models/Counter.js';
import Product from '../models/Product.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { attachOfferDetails, checkProduct, slugify } from '../utils/catalog.js';
import {
  recordInventoryAdjustmentAccounting,
} from '../services/accountingService.js';

const COUNTER = 'product';

/** Stops two products from having the same web address (which comes from the name). */
async function assertNameFree(slug, exceptId = null) {
  if (!slug) throw new ApiError(400, 'Please enter a product name.', { name: 'Please enter a product name.' });
  if (await Product.exists({ slug, ...(exceptId !== null && { id: { $ne: exceptId } }) })) {
    throw new ApiError(409, 'Another product already uses this name.', { name: 'Another product already uses this name.' });
  }
}

async function findProduct(param) {
  const id = Number(param);
  const product = Number.isInteger(id) ? await Product.findOne({ id }) : null;
  if (!product) throw new ApiError(404, 'Product not found.');
  return product;
}

/** GET /api/products — every product, plus the id the next new product will probably get. */
export async function listProducts(_req, res) {
  const [products, lastId] = await Promise.all([Product.find().sort({ id: 1 }), Counter.current(COUNTER)]);
  res.json({ products: products.map((product) => attachOfferDetails(product)), nextId: lastId + 1 });
}

/** POST /api/admin/products */
export async function createProduct(req, res) {
  const fields = checkProduct(req.body);
  const slug = slugify(fields.name);
  await assertNameFree(slug);
  // New products go after the existing ones in "Best selling" unless a rank is sent.
  if (!Number.isInteger(Number(req.body.salesRank))) fields.salesRank = (await Product.countDocuments()) + 1;

  const product = await Product.create({ ...fields, slug, id: await Counter.next(COUNTER) });
  res.status(201).json({ product: attachOfferDetails(product) });
}

/** PATCH /api/admin/products/:id — send only the fields that change (e.g. { inStock: false }). */
export async function updateProduct(req, res) {
  const product = await findProduct(req.params.id);
  const { id: _id, slug: _slug, ...changes } = req.body;
  const stockBefore = Number(product.stockQuantity);
  const fields = checkProduct({ ...product.toJSON(), ...changes });
  const slug = slugify(fields.name);
  if (slug !== product.slug) await assertNameFree(slug, product.id);

  product.set({ ...fields, slug });
  await product.save();

  const stockAfter = Number(product.stockQuantity);
  const signedQuantity = stockAfter - stockBefore;

  if (signedQuantity !== 0) {
    const movement = await InventoryMovement.create({
      product: product._id,
      productId: product.id,
      productName: product.name,
      type: 'adjustment',
      quantity: Math.abs(signedQuantity),
      stockBefore,
      stockAfter,
      referenceType: 'manual',
      note: 'Stock changed through product edit',
    });

    await recordInventoryAdjustmentAccounting({
      adjustmentId: movement._id,
      quantity: signedQuantity,
      unitCost: product.costPrice,
      currency: 'USD',
      date: movement.createdAt || new Date(),
      createdBy: req.user?._id || null,
    });
  }

  res.json({ product: attachOfferDetails(product) });
}

/** DELETE /api/admin/products/:id — past orders keep their own copy of the product details. */
export async function deleteProduct(req, res) {
  const product = await findProduct(req.params.id);
  await product.deleteOne();
  res.status(204).end();
}

/**
 * Adds the 24 sample products (src/data/sampleProducts.json) the first time the server starts,
 * so the shop isn't empty. It never runs again, even if you later delete every product.
 */
export async function addSampleProductsOnce() {
  if (await Counter.exists({ _id: COUNTER })) return;
  if (await Product.exists({})) return;

  const samples = JSON.parse(await readFile(new URL('../data/sampleProducts.json', import.meta.url), 'utf8'));
  await Product.insertMany(samples.map((sample) => ({ ...sample, size: sample.size ?? [], slug: slugify(sample.name) })));
  await Counter.raiseTo(COUNTER, Math.max(...samples.map((sample) => sample.id)));
  console.log(`🌱 Added ${samples.length} sample products to the database`);
}