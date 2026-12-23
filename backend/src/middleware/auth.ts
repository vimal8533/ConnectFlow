import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { verifyAuthToken, type AuthTokenPayload } from '../utils/jwt.js';
import { AppError } from './errorHandler.js';

export interface AuthenticatedRequest extends Request {
  auth?: AuthTokenPayload;
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const token = (req.cookies as Record<string, string | undefined> | undefined)?.[
    env.cookieName
  ];

  if (!token) {
    next(new AppError('Authentication required.', 401));
    return;
  }

  try {
    req.auth = verifyAuthToken(token);
    next();
  } catch {
    next(new AppError('Invalid or expired session.', 401));
  }
}
