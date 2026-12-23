import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { User } from '../models/index.js';
import { getAuthCookieOptions, signAuthToken } from '../utils/jwt.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_SALT_ROUNDS = 12;

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many authentication attempts. Please try again later.',
  },
});

export const authRouter = Router();

authRouter.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const { name, email, password } = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
    };

    if (typeof name !== 'string' || name.trim().length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (typeof password !== 'string' || password.length < 8) {
      throw new AppError('Password must be at least 8 characters.', 400);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      status: 'online',
    });

    const token = signAuthToken({ sub: user.id as string, email: user.email });
    res.cookie(env.cookieName, token, getAuthCookieOptions());

    res.status(201).json({
      status: 'ok',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body as {
      email?: unknown;
      password?: unknown;
    };

    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (typeof password !== 'string' || password.length === 0) {
      throw new AppError('Password is required.', 400);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    user.status = 'online';
    user.lastSeen = new Date();
    await user.save();

    const token = signAuthToken({ sub: user.id as string, email: user.email });
    res.cookie(env.cookieName, token, getAuthCookieOptions());

    res.status(200).json({
      status: 'ok',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) {
      throw new AppError('Authentication required.', 401);
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    res.status(200).json({
      status: 'ok',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', (_req, res) => {
  const isProd = env.nodeEnv === 'production';
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });
  res.status(200).json({
    status: 'ok',
    message: 'Signed out successfully.',
  });
});
