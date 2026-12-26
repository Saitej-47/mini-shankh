import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { HttpError, wrap } from '../middleware/error.js';

export const login = wrap(async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') throw new HttpError(400, 'Email and password required');
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, 'Wrong email or password');
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  const { passwordHash, ...safe } = user.toObject();
  res.json({ token, user: safe });
});

export const me = (req, res) => res.json(req.user);
export const listUsers = wrap(async (req, res) => res.json(await User.find().sort('name')));