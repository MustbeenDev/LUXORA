import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { NEWSLETTER_COUPON } from '../data/storeOptions.js';
import { queueEmail } from '../emails/mailer.js';
import { newsletterWelcomeEmail } from '../emails/templates.js';
import Coupon from '../models/Coupon.js';
import Subscriber from '../models/Subscriber.js';
import { ApiError } from '../utils/ApiError.js';
import { isCouponExpired } from '../utils/pricing.js';
import { assertValid, isEmail, normalizeEmail, text } from '../utils/validate.js';

const SOURCES = ['home', 'blog', 'footer'];

async function welcomeCoupon() {
  const coupon = await Coupon.findOne({ code: NEWSLETTER_COUPON });
  return coupon && coupon.active && !isCouponExpired(coupon) ? coupon : null;
}

export async function subscribe(req, res) {
  const email = normalizeEmail(req.body.email);
  assertValid({
    email: !email ? 'Please enter your email address.' : isEmail(email) ? null : 'Please enter a valid email address.',
  });
  const source = SOURCES.includes(req.body.source) ? req.body.source : 'footer';

  const existing = await Subscriber.findOne({ email });
  if (existing) {
    if (!existing.subscribed) {
      existing.subscribed = true;
      existing.unsubscribedAt = null;
      await existing.save();
    }
    res.json({ ok: true });
    return;
  }

  let subscriber;
  try {
    subscriber = await Subscriber.create({ email, source, token: randomBytes(24).toString('hex') });
  } catch (error) {
    if (error.code === 11000) {
      res.json({ ok: true });
      return;
    }
    throw error;
  }
  res.status(201).json({ ok: true });
  queueEmail(welcomeCoupon().then((coupon) => newsletterWelcomeEmail(subscriber, coupon)));
}

export async function unsubscribe(req, res) {
  const token = text(req.body.token);
  const subscriber = /^[a-f0-9]{48}$/.test(token) ? await Subscriber.findOne({ token }) : null;
  if (!subscriber) throw new ApiError(404, 'This unsubscribe link isn’t valid. It may have been copied incorrectly.');
  if (subscriber.subscribed) {
    subscriber.subscribed = false;
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();
  }
  res.json({ email: subscriber.email });
}

export async function listSubscribers(_req, res) {
  res.json({ subscribers: await Subscriber.find().sort({ createdAt: -1, _id: -1 }) });
}

export async function deleteSubscriber(req, res) {
  const subscriber = mongoose.isValidObjectId(req.params.id) ? await Subscriber.findById(req.params.id) : null;
  if (!subscriber) throw new ApiError(404, 'Subscriber not found.');
  await subscriber.deleteOne();
  res.status(204).end();
}