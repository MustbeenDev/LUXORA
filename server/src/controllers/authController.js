import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { queueEmail, sendEmail } from '../emails/mailer.js';
import { passwordChangedEmail, passwordResetEmail, welcomeEmail } from '../emails/templates.js';
import { getSessionUser } from '../middleware/auth.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { endSession, startSession } from '../utils/session.js';
import { assertValid, checkPersonalDetails, isEmail, normalizeEmail, passwordProblem } from '../utils/validate.js';

// Compared against when an email isn't registered, so a wrong email takes as long as a wrong password
// (otherwise the response time would reveal which emails have accounts).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const RESET_LINK_HOURS = 1;
const RESET_EMAIL_GAP_MS = 60 * 1000; // at most one reset email a minute for the same account
const RESET_LINK_EXPIRED = 'This link has expired or has already been used. Please ask for a new one.';

// Only a hash of the token is saved, so a copy of the database can't be used to reset passwords.
const hashToken = (token) => createHash('sha256').update(String(token)).digest('hex');

/** GET /api/auth/session — the signed-in user, or null for guests. */
export async function getSession(req, res) {
  const user = await getSessionUser(req);
  res.json({ user });
}

/** POST /api/auth/register — creates a customer account and signs it in. */
export async function register(req, res) {
  const details = checkPersonalDetails(req.body, { password: passwordProblem(req.body.password) });

  if (await User.exists({ email: details.email })) {
    throw new ApiError(409, 'An account with this email already exists. Try logging in instead.', {
      email: 'An account with this email already exists.',
    });
  }

  // The role is never taken from the request: everyone who signs up is a customer.
  const user = new User({ ...details, role: 'customer' });
  await user.setPassword(req.body.password);
  await user.save();

  startSession(res, user, true);
  res.status(201).json({ user });
  queueEmail(welcomeEmail(user));
}

/** Finds the user and checks the password. Throws the same error for a wrong email or password. */
async function verifyCredentials(body) {
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  assertValid({
    email: !email ? 'Please enter your email address.' : !isEmail(email) ? 'Please enter a valid email address.' : null,
    password: password ? null : 'Please enter your password.',
  });

  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user ? await user.checkPassword(password) : await bcrypt.compare(password, DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, 'Incorrect email or password.');
  return user;
}

/** POST /api/auth/login */
export async function login(req, res) {
  const user = await verifyCredentials(req.body);
  startSession(res, user, req.body.remember !== false);
  res.json({ user });
}

/** POST /api/auth/admin-login — like login, but only for accounts with the admin role. */
export async function adminLogin(req, res) {
  const user = await verifyCredentials(req.body);
  if (user.role !== 'admin') throw new ApiError(403, 'This account doesn’t have admin access.');
  startSession(res, user, req.body.remember !== false);
  res.json({ user });
}

/** POST /api/auth/logout */
export function logout(_req, res) {
  endSession(res);
  res.status(204).end();
}

/**
 * POST /api/auth/forgot-password — emails a reset link when the email has an account.
 * It answers before looking the email up, and always the same way, so it never reveals
 * whether an email is registered.
 */
export async function forgotPassword(req, res) {
  const email = normalizeEmail(req.body.email);
  assertValid({
    email: !email ? 'Please enter your email address.' : isEmail(email) ? null : 'Please enter a valid email address.',
  });
  res.json({ ok: true });
  sendResetLink(email).catch((error) => console.error(`⚠️  Password reset email couldn’t be sent: ${error.message}`));
}

async function sendResetLink(email) {
  const user = await User.findOne({ email }).select('+resetEmailSentAt');
  if (!user) return;
  if (user.resetEmailSentAt && Date.now() - user.resetEmailSentAt.getTime() < RESET_EMAIL_GAP_MS) return;

  const token = randomBytes(32).toString('hex');
  user.resetTokenHash = hashToken(token); // a new link replaces any older one
  user.resetTokenExpires = new Date(Date.now() + RESET_LINK_HOURS * 60 * 60 * 1000);
  user.resetEmailSentAt = new Date();
  await user.save();
  await sendEmail(await passwordResetEmail(user, `${env.siteUrl}/reset-password?token=${token}`));
}

/** The account a reset link belongs to — or a 400 error when the link is wrong, used or expired. */
async function findUserByResetToken(token) {
  const user =
    typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)
      ? await User.findOne({ resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() } })
      : null;
  if (!user) throw new ApiError(400, RESET_LINK_EXPIRED, { token: RESET_LINK_EXPIRED });
  return user;
}

/** POST /api/auth/reset-password/check — { token } → { email } while the link still works. */
export async function checkResetToken(req, res) {
  const user = await findUserByResetToken(req.body.token);
  res.json({ email: user.email });
}

/**
 * POST /api/auth/reset-password — { token, password }. Saves the new password, signs out every
 * other device, and signs in this one.
 */
export async function resetPassword(req, res) {
  const user = await findUserByResetToken(req.body.token);
  assertValid({ password: passwordProblem(req.body.password) });

  await user.setPassword(req.body.password);
  user.resetTokenHash = undefined; // the link works once
  user.resetTokenExpires = undefined;
  await user.save();

  startSession(res, user, true);
  res.json({ user });
  queueEmail(passwordChangedEmail(user));
}