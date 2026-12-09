/** The signed-in customer's own account (all routes use requireAuth, so req.user is set). */
import mongoose from 'mongoose';
import { queueEmail } from '../emails/mailer.js';
import { passwordChangedEmail } from '../emails/templates.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { startSession } from '../utils/session.js';
import { assertValid, checkAddress, checkPersonalDetails, passwordProblem } from '../utils/validate.js';

const MAX_ADDRESSES = 10;
const PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;

/** PATCH /api/account/profile — name, email and phone. */
export async function updateProfile(req, res) {
  const details = checkPersonalDetails(req.body);
  const gender = typeof req.body.gender === 'string' ? req.body.gender : 'Prefer not to say';
  const allowedGenders = ['Male', 'Female', 'Other', 'Prefer not to say'];
  if (!allowedGenders.includes(gender)) throw new ApiError(400, 'Choose a valid gender option.');

  const bio = typeof req.body.bio === 'string' ? req.body.bio.trim().slice(0, 300) : '';
  const jobTitle = typeof req.body.jobTitle === 'string' ? req.body.jobTitle.trim().slice(0, 80) : '';
  const profilePicture = Object.prototype.hasOwnProperty.call(req.body, 'profilePicture')
    ? checkProfileImage(req.body.profilePicture)
    : req.user.profilePicture;

  if (await User.exists({ email: details.email, _id: { $ne: req.user._id } })) {
    throw new ApiError(409, 'Another account already uses this email address.', {
      email: 'Another account already uses this email address.',
    });
  }
  req.user.set({
    ...details,
    gender,
    bio,
    jobTitle,
    profilePicture,
  });
  await req.user.save();
  res.json({ user: req.user });
}

/** PATCH /api/account/password — signs out other devices and keeps this one signed in. */
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (typeof currentPassword !== 'string' || !(await user.checkPassword(currentPassword))) {
    throw new ApiError(400, 'Your current password is incorrect.', {
      currentPassword: 'Your current password is incorrect.',
    });
  }
  assertValid({ newPassword: passwordProblem(newPassword) });

  await user.setPassword(newPassword);
  await user.save();
  startSession(res, user, req.auth.remember !== false);
  res.json({ user });
  queueEmail(passwordChangedEmail(user));
}

/** PUT /api/account/addresses — replaces the address book. Exactly one address is the default. */
export async function saveAddresses(req, res) {
  const list = req.body.addresses;
  if (!Array.isArray(list)) throw new ApiError(400, 'Please send a list of addresses.');
  if (list.length > MAX_ADDRESSES) throw new ApiError(400, `You can save up to ${MAX_ADDRESSES} addresses.`);

  const addresses = list.map((raw) => ({
    ...checkAddress(raw),
    // Keep the id of an address that already exists, so it stays the same after editing.
    ...(mongoose.isValidObjectId(raw.id) && { _id: raw.id }),
  }));
  const defaultIndex = Math.max(0, addresses.findIndex((address) => address.isDefault));
  addresses.forEach((address, index) => {
    address.isDefault = index === defaultIndex;
  });

  req.user.addresses = addresses;
  await req.user.save();
  res.json({ user: req.user });
}

function checkProfileImage(value) {
  if (value == null || value === '') return '';
  if (typeof value !== 'string') throw new ApiError(400, 'Choose a valid profile image.');
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) throw new ApiError(400, 'Profile images must be JPG, JPEG, PNG or WEBP.');
  const size = Math.floor((match[2].length * 3) / 4) - (match[2].endsWith('==') ? 2 : match[2].endsWith('=') ? 1 : 0);
  if (size > PROFILE_IMAGE_BYTES) throw new ApiError(400, 'Profile images must be smaller than 2 MB.');
  return value;
}