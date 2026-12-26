import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { HttpError, wrap } from './error.js';

export const auth = wrap(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Missing token');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { throw new HttpError(401, 'Invalid or expired token'); }
  req.user = await User.findById(payload.id);
  if (!req.user) throw new HttpError(401, 'User no longer exists');
  next();
});

export const adminOnly = (req, res, next) =>
  next(req.user.role === 'admin' ? undefined : new HttpError(403, 'Admin only'));