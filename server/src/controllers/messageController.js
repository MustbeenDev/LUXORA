import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { CONTACT_TOPICS } from '../data/storeOptions.js';
import { queueEmail } from '../emails/mailer.js';
import { contactAlertEmail } from '../emails/templates.js';
import Message from '../models/Message.js';
import { ApiError } from '../utils/ApiError.js';
import { assertValid, isEmail, normalizeEmail, text } from '../utils/validate.js';

const MAX_MESSAGE = 1000;

/** "#lx 1234567" → "LX-1234567" */
const normalizeOrderNumber = (value) =>
  text(value).toUpperCase().replace(/^#/, '').replace(/\s+/g, '').replace(/^LX-?/, 'LX-');

/** Checks the Contact form (same rules as the website). Field names match the form. */
function checkMessage(body) {
  const topic = CONTACT_TOPICS.find((item) => item.value === body.topic);
  const message = {
    name: text(body.name),
    email: normalizeEmail(body.email),
    phone: text(body.phone),
    topic: topic?.value,
    orderNumber: topic?.needsOrder ? normalizeOrderNumber(body.orderNumber) : '',
    message: text(body.message),
  };

  const errors = {};
  if (message.name.length < 2) errors.name = 'Please enter your name.';
  else if (message.name.length > 80) errors.name = 'Please use 80 characters or fewer.';
  if (!message.email) errors.email = 'Please enter your email address.';
  else if (!isEmail(message.email)) errors.email = 'Please enter a valid email address.';
  const phoneDigits = message.phone.replace(/\D/g, '').length;
  if (phoneDigits && (phoneDigits < 10 || phoneDigits > 15)) errors.phone = 'Please enter a valid phone number.';
  if (!topic) errors.topic = 'Please choose a topic.';
  else if (topic.needsOrder && !/^LX-\d{4,}$/.test(message.orderNumber)) {
    errors.orderNumber = 'Please enter your order number, e.g. LX-1234567.';
  }
  if (message.message.length < 10) errors.message = 'Please write a few more words (at least 10 characters).';
  else if (message.message.length > MAX_MESSAGE) errors.message = 'Please keep your message under 1,000 characters.';

  assertValid(errors);
  return message;
}

async function findMessage(id) {
  const message = mongoose.isValidObjectId(id) ? await Message.findById(id) : null;
  if (!message) throw new ApiError(404, 'Message not found.');
  return message;
}

/* ------------------------------------------------------------------ Shop */

/** POST /api/messages — the Contact form. The message appears in Admin → Messages (and in NOTIFY_EMAIL's inbox). */
export async function sendMessage(req, res) {
  const message = await Message.create(checkMessage(req.body));
  res.status(201).json({ ok: true });
  if (env.email.notify) queueEmail(contactAlertEmail(message));
}

/* ----------------------------------------------------------------- Admin */

/** GET /api/admin/messages — newest first. */
export async function listMessages(_req, res) {
  res.json({ messages: await Message.find().sort({ createdAt: -1 }) });
}

/** PATCH /api/admin/messages/:id — { read }, { archived } and/or { replied } (true = replied now). */
export async function updateMessage(req, res) {
  const message = await findMessage(req.params.id);
  const { read, archived, replied } = req.body;
  if (typeof read === 'boolean') message.read = read;
  if (typeof archived === 'boolean') message.archived = archived;
  if (typeof replied === 'boolean') message.repliedAt = replied ? (message.repliedAt ?? new Date()) : null;
  await message.save();
  res.json({ message });
}

/** POST /api/admin/messages/mark-read — { ids: [...] } */
export async function markMessagesRead(req, res) {
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).filter((id) => mongoose.isValidObjectId(id));
  const result = await Message.updateMany({ _id: { $in: ids }, read: false }, { read: true });
  res.json({ updated: result.modifiedCount });
}

/** DELETE /api/admin/messages/:id */
export async function deleteMessage(req, res) {
  const message = await findMessage(req.params.id);
  await message.deleteOne();
  res.status(204).end();
}