import Product from '../models/Product.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { ApiError } from '../utils/ApiError.js';
import {
  recordInventoryAdjustmentAccounting,
} from '../services/accountingService.js';

const DEFAULT_LOW_STOCK = 5;

async function findProduct(productId) {
  const id = Number(productId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'Invalid product ID.');
  }

  const product = await Product.findOne({ id });

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  return product;
}

function getStockStatus(quantity, threshold = DEFAULT_LOW_STOCK) {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= threshold) return 'low_stock';
  return 'in_stock';
}

/**
 * GET /api/admin/inventory/overview
 * Returns inventory summary and product stock information.
 */
export async function getInventoryOverview(req, res) {
  const threshold = Math.max(
    0,
    Number(req.query.threshold) || DEFAULT_LOW_STOCK,
  );

  const products = await Product.find().sort({ name: 1 });

  const totalProducts = products.length;

  const totalUnits = products.reduce(
    (total, product) => total + product.stockQuantity,
    0,
  );

  const lowStockProducts = products.filter(
    (product) =>
      product.stockQuantity > 0 &&
      product.stockQuantity <= threshold,
  );

  const outOfStockProducts = products.filter(
    (product) => product.stockQuantity <= 0,
  );

  const inventoryProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    image: product.image,
    category: product.category,
    price: product.price,
    stockQuantity: product.stockQuantity,
    inStock: product.stockQuantity > 0,
    stockStatus: getStockStatus(product.stockQuantity, threshold),
  }));

  res.json({
    summary: {
      totalProducts,
      totalUnits,
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
      inStockCount: totalProducts - outOfStockProducts.length,
    },
    threshold,
    products: inventoryProducts,
  });
}

/**
 * GET /api/admin/inventory/movements
 * Returns stock movement history with pagination.
 */
export async function listInventoryMovements(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(req.query.limit) || 20),
  );

  const filter = {};

  if (req.query.productId) {
    const productId = Number(req.query.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ApiError(400, 'Invalid product ID.');
    }

    filter.productId = productId;
  }

  if (req.query.type) {
    const allowedTypes = [
      'purchase_received',
      'manual_in',
      'manual_out',
      'damaged',
      'returned',
      'adjustment',
    ];

    if (!allowedTypes.includes(req.query.type)) {
      throw new ApiError(400, 'Invalid movement type.');
    }

    filter.type = req.query.type;
  }

  const [movements, total] = await Promise.all([
    InventoryMovement.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    InventoryMovement.countDocuments(filter),
  ]);

  res.json({
    movements,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

/**
 * POST /api/admin/inventory/adjust
 *
 * Manual stock operations:
 * manual_in  -> increase stock
 * manual_out -> decrease stock
 * damaged    -> decrease stock
 * adjustment -> set stock to an exact quantity using newStock
 */
export async function adjustStock(req, res) {
  const {
    productId,
    type,
    quantity,
    newStock,
    note = '',
  } = req.body;

  const allowedTypes = [
    'manual_in',
    'manual_out',
    'damaged',
    'adjustment',
  ];

  if (!allowedTypes.includes(type)) {
    throw new ApiError(400, 'Invalid stock adjustment type.');
  }

  if (typeof note !== 'string' || note.length > 500) {
    throw new ApiError(400, 'Note must not exceed 500 characters.');
  }

  const product = await findProduct(productId);

  const stockBefore = product.stockQuantity;
  let stockAfter;
  let movementQuantity;

  if (type === 'adjustment') {
    const targetStock = Number(newStock);

    if (
      newStock === undefined ||
      !Number.isFinite(targetStock) ||
      targetStock < 0
    ) {
      throw new ApiError(400, 'Enter a valid new stock quantity.');
    }

    stockAfter = targetStock;
    movementQuantity = Math.abs(stockAfter - stockBefore);

    if (movementQuantity === 0) {
      throw new ApiError(400, 'Stock quantity is already the same.');
    }
  } else {
    const amount = Number(quantity);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ApiError(400, 'Enter a valid quantity greater than zero.');
    }

    movementQuantity = amount;

    if (type === 'manual_in') {
      stockAfter = stockBefore + amount;
    } else {
      stockAfter = stockBefore - amount;
    }

    if (stockAfter < 0) {
      throw new ApiError(
        400,
        `Insufficient stock. Available quantity: ${stockBefore}.`,
      );
    }
  }

  product.stockQuantity = stockAfter;
  product.inStock = stockAfter > 0;

  await product.save();

  const movement = await InventoryMovement.create({
    product: product._id,
    productId: product.id,
    productName: product.name,
    type,
    quantity: movementQuantity,
    stockBefore,
    stockAfter,
    referenceType: 'manual',
    note: note.trim(),
  });

  const signedQuantity = stockAfter - stockBefore;

  if (signedQuantity !== 0) {
    await recordInventoryAdjustmentAccounting({
      adjustmentId: movement._id,
      quantity: signedQuantity,
      unitCost: product.costPrice,
      currency: 'USD',
      date: movement.createdAt || new Date(),
      createdBy: req.user?._id || null,
    });
  }

  res.status(201).json({
    message: 'Inventory updated successfully.',
    product: {
      id: product.id,
      name: product.name,
      stockQuantity: product.stockQuantity,
      inStock: product.inStock,
      stockStatus: getStockStatus(product.stockQuantity),
    },
    movement,
  });
}
