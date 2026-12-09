import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { readSession } from '../utils/session.js';

/** The signed-in user (fresh from the database), or null. */
export async function getSessionUser(req) {
  const session = readSession(req);
  if (!session) return null;
  const user = await User.findById(session.sub).select('+passwordChangedAt');
  if (!user) return null;
  // A password change signs out every older login.
  if (user.passwordChangedAt && session.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
  req.auth = session; // token details, e.g. req.auth.remember
  return user;
}

/** Only signed-in users. Puts the user on req.user. */
export async function requireAuth(req, _res, next) {
  const user = await getSessionUser(req);
  if (!user) throw new ApiError(401, 'Please log in to continue.');
  req.user = user;
  next();
}

/**
 * Only admins (use after requireAuth). The role is read from the database on every request,
 * so taking admin rights away works straight away.
 */
export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') throw new ApiError(403, 'This account doesn’t have admin access.');
  next();
}