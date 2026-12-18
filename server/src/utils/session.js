import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const COOKIE_NAME = 'luxora_session';
const DAY = 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? 'none' : 'lax',
  path: '/',
};

export function startSession(res, user, remember = true) {
  const token = jwt.sign({
    sub: user.id,
    remember,
    role: user.role,
    supplierId: user.role === 'supplier' ? String(user.supplierId || '') : undefined,
  }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: remember ? '30d' : '1d',
  });
  res.cookie(COOKIE_NAME, token, remember ? { ...cookieOptions, maxAge: 30 * DAY } : cookieOptions);
}

export function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

export function readSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}