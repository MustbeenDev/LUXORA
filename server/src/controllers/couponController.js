import { readFile } from 'node:fs/promises';
import Counter from '../models/Counter.js';
import Coupon from '../models/Coupon.js';
import { ApiError } from '../utils/ApiError.js';
import { formatWholePrice, isCouponExpired, normalizeCode } from '../utils/pricing.js';
import { assertValid, text } from '../utils/validate.js';

const TYPES = ['percent', 'fixed', 'shipping'];
const isBlank = (value) => value === null || value === undefined || value === '';
const toMoney = (value) => Math.round(Number(value) * 100) / 100;

/** Description used when the admin leaves it empty, e.g. "$50 off orders over $500" (same as the website). */
function describeCoupon({ type, value, minSubtotal }) {
  const over = minSubtotal > 0 ? `orders over ${formatWholePrice(minSubtotal)}` : '';
  if (type === 'shipping') return over ? `Free delivery on ${over}` : 'Free delivery on any order';
  const amount = type === 'percent' ? `${value}%` : formatWholePrice(value);
  return `${amount} off ${over || 'your order'}`;
}

/** Checks a coupon from Admin → Coupons (same rules as that form). Field names match the form. */
function checkCoupon(raw, { isNew }) {
  const coupon = {
    code: normalizeCode(raw.code),
    type: raw.type,
    value: raw.type === 'shipping' ? 0 : toMoney(raw.value),
    minSubtotal: isBlank(raw.minSubtotal) ? 0 : toMoney(raw.minSubtotal),
    description: text(raw.description).replace(/\.+$/, ''),
    active: raw.active !== false,
    expiresAt: isBlank(raw.expiresAt) ? null : raw.expiresAt,
    showInCart: raw.showInCart === true,
  };

  const errors = {};
  if (isNew && !/^[A-Z0-9_-]{3,20}$/.test(coupon.code)) {
    errors.code = coupon.code ? 'Use 3–20 letters, numbers, dashes or underscores (no spaces).' : 'Please enter a code.';
  }
  if (!TYPES.includes(coupon.type)) errors.type = 'Please choose a type.';
  else if (coupon.type === 'percent' && !(Number.isInteger(coupon.value) && coupon.value >= 1 && coupon.value <= 100)) {
    errors.value = 'Enter a whole number from 1 to 100.';
  } else if (coupon.type === 'fixed') {
    if (!(Number.isFinite(coupon.value) && coupon.value > 0)) errors.value = 'Enter an amount greater than 0.';
    else if (coupon.value > 10000) errors.value = 'That amount looks too high.';
  }
  if (!(Number.isFinite(coupon.minSubtotal) && coupon.minSubtotal >= 0 && coupon.minSubtotal <= 1000000)) {
    errors.minSubtotal = 'Enter 0 or more, or leave it empty.';
  }
  if (coupon.description.length > 80) errors.description = 'Keep the description under 80 characters.';
  if (coupon.expiresAt !== null && !(typeof coupon.expiresAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(coupon.expiresAt) && !Number.isNaN(Date.parse(coupon.expiresAt)))) {
    errors.expiresAt = 'Choose a valid date.';
  }
  assertValid(errors);

  coupon.description ||= describeCoupon(coupon);
  if (!isNew) delete coupon.code; // a code never changes once created
  return coupon;
}

async function findCoupon(code) {
  const coupon = await Coupon.findOne({ code: normalizeCode(code) });
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  return coupon;
}

/* ------------------------------------------------------------------ Shop */

/**
 * GET /api/coupons?code=SAVE50 — the codes suggested in the cart, plus `code` (the one saved in the
 * customer's cart) so the cart can check it is still valid. Other codes are never listed.
 */
export async function listCartCoupons(req, res) {
  const code = normalizeCode(req.query.code);
  const coupons = await Coupon.find({ $or: [{ showInCart: true, active: true }, ...(code ? [{ code }] : [])] }).sort({ _id: 1 });
  res.json({ coupons: coupons.filter((coupon) => coupon.code === code || !isCouponExpired(coupon)) });
}

/** GET /api/coupons/:code — one code typed in the cart. 404 when it doesn't exist. */
export async function getCoupon(req, res) {
  const code = normalizeCode(req.params.code);
  const coupon = await Coupon.findOne({ code });
  if (!coupon) throw new ApiError(404, `“${code}” is not a valid coupon code.`);
  res.json({ coupon });
}

/* ----------------------------------------------------------------- Admin */

/** GET /api/admin/coupons — every coupon, oldest first. */
export async function listCoupons(_req, res) {
  res.json({ coupons: await Coupon.find().sort({ _id: 1 }) });
}

/** POST /api/admin/coupons */
export async function createCoupon(req, res) {
  const fields = checkCoupon(req.body, { isNew: true });
  if (await Coupon.exists({ code: fields.code })) {
    throw new ApiError(409, 'A coupon with this code already exists.', { code: 'A coupon with this code already exists.' });
  }
  res.status(201).json({ coupon: await Coupon.create(fields) });
}

/** PATCH /api/admin/coupons/:code — send only what changes, e.g. { active: false }. */
export async function updateCoupon(req, res) {
  const coupon = await findCoupon(req.params.code);
  coupon.set(checkCoupon({ ...coupon.toJSON(), ...req.body }, { isNew: false }));
  await coupon.save();
  res.json({ coupon });
}

/** DELETE /api/admin/coupons/:code — past orders keep the code and discount they used. */
export async function deleteCoupon(req, res) {
  const coupon = await findCoupon(req.params.code);
  await coupon.deleteOne();
  res.status(204).end();
}

/**
 * Adds the sample coupons (src/data/sampleCoupons.json) the first time the server starts.
 * It never runs again, even if you later delete them.
 */
export async function addSampleCouponsOnce() {
  const MARKER = 'sample-coupons'; // remembered in the counters collection
  if (await Counter.exists({ _id: MARKER })) return;
  if (!(await Coupon.exists({}))) {
    const samples = JSON.parse(await readFile(new URL('../data/sampleCoupons.json', import.meta.url), 'utf8'));
    await Coupon.insertMany(samples);
    console.log(`🌱 Added ${samples.length} sample coupons to the database`);
  }
  await Counter.raiseTo(MARKER, 1);
}