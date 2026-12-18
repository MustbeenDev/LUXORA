
import {
  DEFAULT_DELIVERY,
  DELIVERY_METHODS,
  MAX_CART_LINES,
  MAX_QUANTITY_PER_ITEM,
} from '../data/storeOptions.js';

import Coupon from '../models/Coupon.js';
import Product from '../models/Product.js';
import SellerListing from '../models/SellerListing.js';
import Settings from '../models/Settings.js';

import { ApiError } from './ApiError.js';
import { calculateOfferPrice } from './catalog.js';
import { text } from './validate.js';
import { getSuspendedSellerIds } from '../services/marketplaceService.js';

export const roundMoney = (value) => Math.round(value * 100) / 100;

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
});

const wholeMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export const formatPrice = (value) => money.format(value);
export const formatWholePrice = (value) => wholeMoney.format(value);

export const normalizeCode = (code) => text(code).toUpperCase();

export const todayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const isCouponExpired = (coupon, today = todayKey()) =>
  Boolean(coupon.expiresAt && coupon.expiresAt < today);

export function couponProblem(coupon, subtotal) {
  if (!coupon.active) return `${coupon.code} is no longer available.`;
  if (isCouponExpired(coupon)) return `${coupon.code} has expired.`;

  if (subtotal < coupon.minSubtotal) {
    return `Add ${formatPrice(coupon.minSubtotal - subtotal)} more to use ${coupon.code}.`;
  }

  return null;
}

export async function getDeliveryRates() {
  const settings = await Settings.findById('store').lean();
  return { ...DEFAULT_DELIVERY, ...(settings?.delivery ?? {}) };
}

const dayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

export function getEtaWindow([minDays, maxDays], from = new Date()) {
  const add = (days) => {
    const date = new Date(from);
    date.setDate(date.getDate() + days);
    return dayFormat.format(date);
  };

  return `${add(minDays)} – ${add(maxDays)}`;
}

export const finishLabel = (value) =>
  value.charAt(0).toUpperCase() + value.slice(1);

export const productFinishes = (product) =>
  product.finishes?.length ? product.finishes : [product.color];

const CART_CHANGED =
  'Your cart has changed. Please check it and try again.';

/**
 * Cart line format:
 * Legacy: { id, finish, quantity }
 * Marketplace: { id, listingId, finish, quantity }
 *
 * listingId identifies the seller's listing.
 * Seller identity and prices are always loaded from the database.
 */
export async function priceOrder({
  lines,
  couponCode,
  deliveryId,
}) {
  if (!Array.isArray(lines) || !lines.length) {
    throw new ApiError(400, 'Your cart is empty.', {
      cart: 'Your cart is empty.',
    });
  }

  if (lines.length > MAX_CART_LINES) {
    throw new ApiError(400, 'Too many items in one order.', {
      cart: 'Too many items in one order.',
    });
  }

  const cleanLines = lines.map((line) => ({
    id: Number(line?.id),
    listingId: line?.listingId ? String(line.listingId) : null,
    finish: text(line?.finish),
    quantity: Number(line?.quantity),
  }));

  if (
    cleanLines.some(
      (line) =>
        !Number.isInteger(line.id) ||
        !Number.isInteger(line.quantity) ||
        line.quantity < 1 ||
        line.quantity > MAX_QUANTITY_PER_ITEM,
    )
  ) {
    const message = `You can order up to ${MAX_QUANTITY_PER_ITEM} of each item. Please lower the quantity in your cart.`;

    throw new ApiError(400, message, { cart: message });
  }

  const delivery = DELIVERY_METHODS.find(
    (method) => method.id === deliveryId,
  );

  if (!delivery) {
    throw new ApiError(400, 'Please choose a delivery method.', {
      delivery: 'Please choose a delivery method.',
    });
  }

  const listingIds = cleanLines
    .map((line) => line.listingId)
    .filter(Boolean);

  const hasLegacyLines = cleanLines.some((line) => !line.listingId);

  if (listingIds.length && hasLegacyLines) {
    throw new ApiError(
      400,
      'Please refresh your cart before checking out.',
      { cart: 'Your cart contains incompatible product entries.' },
    );
  }

  let items = [];

  if (listingIds.length) {
    if (listingIds.length !== cleanLines.length) {
      throw new ApiError(400, 'Invalid seller listing in cart.');
    }

    const uniqueIds = [...new Set(listingIds)];

    // Listings of suspended stores can't be bought.
    const suspended = await getSuspendedSellerIds();

    const listings = await SellerListing.find({
      _id: { $in: uniqueIds },
      status: 'active',
      seller: { $nin: suspended },
    })
      .select('+costPrice')
      .populate('product');

    const byListingId = new Map(
      listings.map((listing) => [
        listing._id.toString(),
        listing,
      ]),
    );

    items = cleanLines.map((line) => {
      const listing = byListingId.get(line.listingId);
      const product = listing?.product;

      if (!listing || !product || product.id !== line.id) {
        throw new ApiError(409, CART_CHANGED, {
          cart: CART_CHANGED,
        });
      }

      if (listing.stockQuantity <= 0) {
        const message = `“${product.name}” is now out of stock. Please remove it from your cart.`;

        throw new ApiError(409, message, { cart: message });
      }

      if (line.quantity > listing.stockQuantity) {
        throw new ApiError(
          409,
          `Only ${listing.stockQuantity} “${product.name}” item${listing.stockQuantity === 1 ? '' : 's'} available. Please lower the quantity.`,
          { cart: 'The quantity exceeds available stock.' },
        );
      }

      const finishes = productFinishes(product);
      const finish = finishes.includes(line.finish)
        ? line.finish
        : finishes[0];

      const price = calculateOfferPrice(
        listing.price,
        listing.offer,
      );

      return {
        id: product.id,
        catalogProductId: product._id,
        sellerListingId: listing._id,
        sellerId: listing.seller,
        name: product.name,
        image: product.image,
        finish,
        finishLabel: finishLabel(finish),
        quantity: line.quantity,
        price,
        costPrice: Number(listing.costPrice || 0),
        originalPrice: listing.price,
        offerDiscount: roundMoney(
          Math.max(0, listing.price - price),
        ),
        offerTitle:
          price < listing.price
            ? listing.offer?.title || 'Limited-Time Offer'
            : null,
      };
    });
  } else {
    const products = await Product.find({
      id: { $in: cleanLines.map((line) => line.id) },
    });

    const byId = new Map(
      products.map((product) => [product.id, product]),
    );

    items = cleanLines.map((line) => {
      const product = byId.get(line.id);

      if (!product) {
        throw new ApiError(409, CART_CHANGED, {
          cart: CART_CHANGED,
        });
      }

      if (!product.inStock || product.stockQuantity <= 0) {
        const message = `“${product.name}” is now out of stock. Please remove it from your cart.`;

        throw new ApiError(409, message, { cart: message });
      }

      const finishes = productFinishes(product);
      const finish = finishes.includes(line.finish)
        ? line.finish
        : finishes[0];

      const price = calculateOfferPrice(
        product.price,
        product.offer,
      );

      return {
        id: product.id,
        name: product.name,
        image: product.image,
        finish,
        finishLabel: finishLabel(finish),
        quantity: line.quantity,
        price,
        costPrice: Number(product.costPrice || 0),
        originalPrice: product.price,
        offerDiscount: roundMoney(
          Math.max(0, product.price - price),
        ),
        offerTitle:
          price < product.price
            ? product.offer?.title || 'Limited-Time Offer'
            : null,
      };
    });

    const requestedByProduct = new Map();

    for (const line of cleanLines) {
      requestedByProduct.set(
        line.id,
        (requestedByProduct.get(line.id) ?? 0) + line.quantity,
      );
    }

    for (const [productId, requestedQuantity] of requestedByProduct) {
      const product = byId.get(productId);

      if (
        product &&
        requestedQuantity > product.stockQuantity
      ) {
        throw new ApiError(
          409,
          `Only ${product.stockQuantity} “${product.name}” item${product.stockQuantity === 1 ? '' : 's'} available. Please lower the quantity.`,
          { cart: 'The quantity exceeds available stock.' },
        );
      }
    }
  }

  const subtotal = roundMoney(
    items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    ),
  );

  let coupon = null;
  let discount = 0;
  let freeStandardDelivery = false;

  const code = normalizeCode(couponCode);

  if (code) {
    coupon = await Coupon.findOne({ code });

    const problem = coupon
      ? couponProblem(coupon, subtotal)
      : `“${code}” is not a valid coupon code.`;

    if (problem) {
      throw new ApiError(409, problem, {
        coupon: problem,
      });
    }

    if (coupon.type === 'percent') {
      discount = roundMoney(
        (subtotal * coupon.value) / 100,
      );
    } else if (coupon.type === 'fixed') {
      discount = Math.min(coupon.value, subtotal);
    } else {
      freeStandardDelivery = true;
    }
  }

  const rates = await getDeliveryRates();

  let shipping = rates.expressRate;

  if (delivery.id === 'standard') {
    shipping =
      subtotal >= rates.freeOver || freeStandardDelivery
        ? 0
        : rates.standardRate;
  }

  return {
    items,
    delivery,
    totals: {
      subtotal,
      discount,
      couponCode: coupon ? coupon.code : null,
      shipping,
      total: roundMoney(
        Math.max(0, subtotal - discount) + shipping,
      ),
    },
  };
}
