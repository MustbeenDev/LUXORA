
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { readSession } from '../utils/session.js';
import Supplier from '../models/Supplier.js';

/** Gets the latest authenticated user from the database. */
export async function getSessionUser(req) {
  const session = readSession(req);

  if (!session) return null;

  const user = await User.findById(session.sub).select('+passwordChangedAt');

  if (!user) return null;

  // Password changes invalidate older sessions.
  if (
    user.passwordChangedAt &&
    session.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
  ) {
    return null;
  }

  req.auth = session;
  return user;
}

/** Requires a signed-in account. */
export async function requireAuth(req, _res, next) {
  const user = await getSessionUser(req);

  if (!user) {
    throw new ApiError(401, 'Please log in to continue.');
  }

  req.user = user;
  next();
}

/** Platform administrator roles: full access to the LUXORA admin panel and all marketplace data. */
export const PLATFORM_ADMIN_ROLES = ['admin', 'super_admin'];

export const isPlatformAdmin = (user) => PLATFORM_ADMIN_ROLES.includes(user?.role);

/** Admin panel access (admin and super_admin). */
export function requireAdmin(req, _res, next) {
  if (!isPlatformAdmin(req.user)) {
    throw new ApiError(403, 'This account doesn’t have admin access.');
  }

  next();
}

/**
 * Store Owner (Seller Portal) access. Platform admins may also run a "house" store.
 * Every seller query is scoped to req.user._id, so one Store Owner never reaches
 * another Store Owner's data.
 */
export function requireStoreOwner(req, _res, next) {
  if (!['seller', 'admin'].includes(req.user?.role)) {
    throw new ApiError(403, 'Seller Portal access only.');
  }

  if (req.user.accountStatus === 'suspended') {
    throw new ApiError(403, 'This store has been suspended. Please contact LUXORA support.');
  }

  next();
}

/** Complete marketplace administrator access. */
export function requireSuperAdmin(req, _res, next) {
  if (req.user?.role !== 'super_admin') {
    throw new ApiError(403, 'Super Admin access only.');
  }

  next();
}

/** Platform administrator access (kept for existing routes). */
export function requireAdminOrSuperAdmin(req, _res, next) {
  if (!isPlatformAdmin(req.user)) {
    throw new ApiError(403, 'Administrator access only.');
  }

  next();
}

/** Supplier account access with database ownership verification. */
export async function requireSupplier(req, _res, next) {
  if (req.user?.role !== 'supplier' || !req.user.supplierId) {
    throw new ApiError(403, 'Supplier access only.');
  }

  if (
    req.auth?.role === 'supplier' &&
    req.auth.supplierId &&
    String(req.auth.supplierId) !== String(req.user.supplierId)
  ) {
    throw new ApiError(403, 'Supplier session is linked to a different account.');
  }

  const supplier = await Supplier.findOne({
    _id: req.user.supplierId,
    userId: req.user._id,
    status: 'active',
  });

  if (!supplier) {
    throw new ApiError(403, 'Supplier account is inactive or not linked.');
  }

  req.supplier = supplier;
  next();
}
