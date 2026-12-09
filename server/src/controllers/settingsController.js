import Settings from '../models/Settings.js';
import { ApiError } from '../utils/ApiError.js';
import { isEmail, text } from '../utils/validate.js';

const STORE_ID = 'store';
const LOGO_IMAGE_BYTES = 2 * 1024 * 1024;
const digitCount = (value) => value.replace(/\D/g, '').length;

/** Checks the settings sent by Admin → Settings (same rules as that form) and returns them cleaned. */
function checkSettings(body = {}) {
  const { announcement = {}, delivery = {}, contact = {} } = body;
  const settings = {
    announcement: { shipping: text(announcement.shipping), slogan: text(announcement.slogan) },
    delivery: {
      freeOver: Number(delivery.freeOver),
      standardRate: Number(delivery.standardRate),
      expressRate: Number(delivery.expressRate),
      returnDays: Number(delivery.returnDays),
    },
    contact: {
      phone: text(contact.phone),
      whatsapp: text(contact.whatsapp),
      email: text(contact.email),
      hours: text(contact.hours),
      replyTime: text(contact.replyTime),
      address: (Array.isArray(contact.address) ? contact.address : []).map(text).filter(Boolean),
    },
  };

  const problems = [];
  const wholeNumber = (value, min, max, label) => {
    if (!Number.isInteger(value) || value < min || value > max) problems.push(`${label} must be a whole number from ${min} to ${max}.`);
  };
  const shortText = (value, label, { required = true, max = 60 } = {}) => {
    if (required && !value) problems.push(`Please enter the ${label}.`);
    else if (value.length > max) problems.push(`Keep the ${label} under ${max} characters.`);
  };

  shortText(settings.announcement.shipping, 'left announcement message', { required: false });
  shortText(settings.announcement.slogan, 'right announcement message');
  wholeNumber(settings.delivery.freeOver, 1, 100000, 'The free-delivery amount');
  wholeNumber(settings.delivery.standardRate, 1, 1000, 'The Standard Delivery charge');
  wholeNumber(settings.delivery.expressRate, 1, 1000, 'The Express Delivery charge');
  wholeNumber(settings.delivery.returnDays, 1, 365, 'The return window');
  const phoneDigits = digitCount(settings.contact.phone);
  if (phoneDigits < 10 || phoneDigits > 15) problems.push('Enter a valid phone number.');
  const whatsappDigits = digitCount(settings.contact.whatsapp);
  if (!settings.contact.whatsapp.startsWith('+') || whatsappDigits < 10 || whatsappDigits > 15) {
    problems.push('The WhatsApp number must include the country code, e.g. +92 300 1234567.');
  }
  if (!isEmail(settings.contact.email.toLowerCase())) problems.push('Enter a valid email address.');
  shortText(settings.contact.hours, 'opening hours');
  shortText(settings.contact.replyTime, 'reply time');
  if (!settings.contact.address.length) problems.push('Please enter your address.');
  if (settings.contact.address.length > 2 || settings.contact.address.some((line) => line.length > 80)) {
    problems.push('Use up to two address lines of 80 characters.');
  }

  if (problems.length) throw new ApiError(400, problems[0]);
  return settings;
}

function checkLogo(value) {
  if (value == null || value === '') return '';
  if (typeof value !== 'string') throw new ApiError(400, 'Choose a valid store logo.');
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) throw new ApiError(400, 'Store logos must be JPG, JPEG, PNG or WEBP.');
  const size = Math.floor((match[2].length * 3) / 4) - (match[2].endsWith('==') ? 2 : match[2].endsWith('=') ? 1 : 0);
  if (size > LOGO_IMAGE_BYTES) throw new ApiError(400, 'Store logos must be smaller than 2 MB.');
  return value;
}

/** GET /api/settings — the saved settings, or null when the website should use its defaults. */
export async function getSettings(_req, res) {
  const settings = await Settings.findById(STORE_ID);
  res.json({ settings });
}

/** PUT /api/admin/settings */
export async function saveSettings(req, res) {
  const existing = await Settings.findById(STORE_ID).lean();
  const settings = await Settings.findOneAndReplace(
    { _id: STORE_ID },
    { _id: STORE_ID, logo: existing?.logo ?? '', ...checkSettings(req.body) },
    { upsert: true, returnDocument: 'after' },
  );
  res.json({ settings });
}

/** DELETE /api/admin/settings — back to the website's defaults. */
export async function resetSettings(_req, res) {
  await Settings.deleteOne({ _id: STORE_ID });
  res.status(204).end();
}

/** PATCH /api/admin/settings/logo — replaces or removes the store logo. */
export async function saveLogo(req, res) {
  const logo = checkLogo(req.body.logo);
  const settings = await Settings.findOneAndUpdate(
    { _id: STORE_ID },
    { $set: { logo } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
  res.json({ settings });
}