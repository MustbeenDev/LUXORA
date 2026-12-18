
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { readSession } from '../utils/session.js';
import Supplier from '../models/Supplier.js';

export async function getSessionUser(req) {
  const session = readSession(req);

  if (!session) return null;

  const user = await User.findById(session.sub).select('+passwordChangedAt');

  if (!user) return null;

  if (
    user.passwordChangedAt &&
    session.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
  ) {
    return null;
  }

  req.auth = session;
  return user;
}

export async function requireAuth(req, _res, next) {
  const user = await getSessionUser(req);

  if (!user) {
    throw new ApiError(401, 'Please log in to continue.');
  }

  req.user = user;
  next();
}

export const PLATFORM_ADMIN_ROLES = ['admin', 'super_admin'];

export const isPlatformAdmin = (user) => PLATFORM_ADMIN_ROLES.includes(user?.role);

export function requireAdmin(req, _res, next) {
  if (!isPlatformAdmin(req.user)) {
    throw new ApiError(403, 'This account doesn’t have admin access.');
  }

  next();
}

export function requireStoreOwner(req, _res, next) {
  if (!['seller', 'admin'].includes(req.user?.role)) {
    throw new ApiError(403, 'Seller Portal access only.');
  }

  if (req.user.accountStatus === 'suspended') {
    throw new ApiError(403, 'This store has been suspended. Please contact LUXORA support.');
  }

  next();
}

export function requireSuperAdmin(req, _res, next) {
  if (req.user?.role !== 'super_admin') {
    throw new ApiError(403, 'Super Admin access only.');
  }

  next();
}

export function requireAdminOrSuperAdmin(req, _res, next) {
  if (!isPlatformAdmin(req.user)) {
    throw new ApiError(403, 'Administrator access only.');
  }

  next();
}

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
