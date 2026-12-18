
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { queueEmail, sendEmail } from '../emails/mailer.js';
import {
  passwordChangedEmail,
  passwordResetEmail,
  welcomeEmail,
} from '../emails/templates.js';
import { getSessionUser } from '../middleware/auth.js';
import User from '../models/User.js';
import Supplier from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';
import { endSession, startSession } from '../utils/session.js';
import {
  assertValid,
  checkPersonalDetails,
  isEmail,
  normalizeEmail,
  passwordProblem,
} from '../utils/validate.js';

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const RESET_LINK_HOURS = 1;
const RESET_EMAIL_GAP_MS = 60 * 1000;
const RESET_LINK_EXPIRED =
  'This link has expired or has already been used. Please ask for a new one.';

const hashToken = (token) =>
  createHash('sha256').update(String(token)).digest('hex');

/** GET /api/auth/session */
export async function getSession(req, res) {
  res.set('Cache-Control', 'no-store');
  const user = await getSessionUser(req);
  res.json({ user });
}

/** POST /api/auth/register — public registration always creates customers. */
export async function register(req, res) {
  const details = checkPersonalDetails(req.body, {
    password: passwordProblem(req.body.password),
  });

  if (await User.exists({ email: details.email })) {
    throw new ApiError(
      409,
      'An account with this email already exists. Try logging in instead.',
      { email: 'An account with this email already exists.' },
    );
  }

  const user = new User({
    ...details,
    role: 'customer',
  });

  await user.setPassword(req.body.password);
  await user.save();

  startSession(res, user, true);
  res.status(201).json({ user });

  queueEmail(welcomeEmail(user));
}

/** Public seller registration; sellers receive access only to seller routes. */
export async function registerSeller(req, res) {
  const details = checkPersonalDetails(req.body, {
    password: passwordProblem(req.body.password),
  });

  if (await User.exists({ email: details.email })) {
    throw new ApiError(
      409,
      'An account with this email already exists. Try logging in instead.',
      { email: 'An account with this email already exists.' },
    );
  }

  const storeName = typeof req.body.storeName === 'string' ? req.body.storeName.trim().slice(0, 80) : '';
  const user = new User({ ...details, role: 'seller', store: { name: storeName } });
  await user.setPassword(req.body.password);
  await user.save();

  startSession(res, user, true);
  res.status(201).json({ user });
}

/** Promote an existing customer after verifying the current password. */
export async function activateSeller(req, res) {
  const user = await verifyCredentials(req.body);

  if (user.role !== 'customer') {
    throw new ApiError(
      403,
      user.role === 'seller'
        ? 'This account already has Seller Portal access.'
        : 'Only customer accounts can activate Seller Portal access.',
    );
  }

  user.role = 'seller';
  await user.save();

  startSession(res, user, true);
  res.json({ user });
}

/** Finds the user and checks the password. */
async function verifyCredentials(body) {
  const email = normalizeEmail(body.email);
  const password =
    typeof body.password === 'string' ? body.password : '';

  assertValid({
    email: !email
      ? 'Please enter your email address.'
      : !isEmail(email)
        ? 'Please enter a valid email address.'
        : null,
    password: password ? null : 'Please enter your password.',
  });

  const user = await User.findOne({ email }).select('+passwordHash');

  const valid = user
    ? await user.checkPassword(password)
    : await bcrypt.compare(password, DUMMY_HASH);

  if (!user || !valid) {
    throw new ApiError(401, 'Incorrect email or password.');
  }

  return user;
}

/** Customer login. */
export async function login(req, res) {
  const user = await verifyCredentials(req.body);

  if (['seller', 'supplier', 'admin', 'super_admin'].includes(user.role)) {
    throw new ApiError(
      403,
      'Please use the correct portal for this account.',
    );
  }

  startSession(res, user, req.body.remember !== false);
  res.json({ user });
}

/** POST /api/auth/admin-login — platform administrator login (admin or super_admin). */
export async function adminLogin(req, res) {
  const user = await verifyCredentials(req.body);

  if (!['admin', 'super_admin'].includes(user.role)) {
    throw new ApiError(
      403,
      'This account doesn’t have admin access.',
    );
  }

  startSession(res, user, req.body.remember !== false);
  res.json({ user });
}

/** POST /api/auth/seller-login — Seller Portal login. */
export async function sellerLogin(req, res) {
  const user = await verifyCredentials(req.body);

  // Keep existing Store Owner accounts working while supporting seller accounts.
  if (!['seller', 'admin'].includes(user.role)) {
    throw new ApiError(
      403,
      'This account doesn’t have Seller Portal access.',
    );
  }

  if (user.accountStatus === 'suspended') {
    throw new ApiError(
      403,
      'This store has been suspended. Please contact LUXORA support.',
    );
  }

  startSession(res, user, req.body.remember !== false);
  res.json({ user });
}

/** POST /api/auth/super-admin-login — Super Admin login. */
export async function superAdminLogin(req, res) {
  const user = await verifyCredentials(req.body);

  if (user.role !== 'super_admin') {
    throw new ApiError(
      403,
      'This account doesn’t have Super Admin access.',
    );
  }

  startSession(res, user, req.body.remember !== false);
  res.json({ user });
}

/** POST /api/auth/supplier-login */
export async function supplierLogin(req, res) {
  const user = await verifyCredentials(req.body);

  if (user.role !== 'supplier' || !user.supplierId) {
    throw new ApiError(
      403,
      'This account doesn’t have a linked supplier account.',
    );
  }

  const supplier = await Supplier.findOne({
    _id: user.supplierId,
    userId: user._id,
    status: 'active',
  });

  if (!supplier) {
    throw new ApiError(
      403,
      'Supplier account is inactive or not linked.',
    );
  }

  startSession(res, user, req.body.remember !== false);
  res.json({ user });
}

/** POST /api/auth/logout */
export function logout(_req, res) {
  endSession(res);
  res.status(204).end();
}

/** POST /api/auth/forgot-password */
export async function forgotPassword(req, res) {
  const email = normalizeEmail(req.body.email);

  assertValid({
    email: !email
      ? 'Please enter your email address.'
      : isEmail(email)
        ? null
        : 'Please enter a valid email address.',
  });

  res.json({ ok: true });

  sendResetLink(email).catch((error) =>
    console.error(
      `⚠️ Password reset email couldn’t be sent: ${error.message}`,
    ),
  );
}

async function sendResetLink(email) {
  const user = await User.findOne({ email }).select(
    '+resetEmailSentAt',
  );

  if (!user) return;

  if (
    user.resetEmailSentAt &&
    Date.now() - user.resetEmailSentAt.getTime() < RESET_EMAIL_GAP_MS
  ) {
    return;
  }

  const token = randomBytes(32).toString('hex');

  user.resetTokenHash = hashToken(token);
  user.resetTokenExpires = new Date(
    Date.now() + RESET_LINK_HOURS * 60 * 60 * 1000,
  );
  user.resetEmailSentAt = new Date();

  await user.save();

  // super_admin uses the same admin panel (there is no separate super-admin site).
  const resetPath =
    ['super_admin', 'admin'].includes(user.role)
      ? '/admin/reset-password'
      : user.role === 'seller'
        ? '/seller/reset-password'
        : user.role === 'supplier'
          ? '/supplier/reset-password'
          : '/reset-password';

  await sendEmail(
    await passwordResetEmail(
      user,
      `${env.siteUrl}${resetPath}?token=${token}`,
    ),
  );
}

/** Finds the account associated with a valid reset token. */
async function findUserByResetToken(token) {
  const user =
    typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)
      ? await User.findOne({
          resetTokenHash: hashToken(token),
          resetTokenExpires: { $gt: new Date() },
        })
      : null;

  if (!user) {
    throw new ApiError(400, RESET_LINK_EXPIRED, {
      token: RESET_LINK_EXPIRED,
    });
  }

  return user;
}

/** POST /api/auth/reset-password/check */
export async function checkResetToken(req, res) {
  const user = await findUserByResetToken(req.body.token);
  res.json({ email: user.email });
}

/** POST /api/auth/reset-password */
export async function resetPassword(req, res) {
  const user = await findUserByResetToken(req.body.token);

  assertValid({
    password: passwordProblem(req.body.password),
  });

  await user.setPassword(req.body.password);

  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;

  await user.save();

  startSession(res, user, true);
  res.json({ user });

  queueEmail(passwordChangedEmail(user));
}
