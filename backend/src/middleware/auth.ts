import { NextFunction, Request, Response } from 'express';
import { forbidden, unauthorized } from '../errors';
import { AuthService } from '../services/authService';
import { AuthUser } from '../types';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/** Requires a valid Bearer token and attaches the user to the request. */
export const authenticate = (auth: AuthService) => (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(unauthorized('Authentication required'));
  try {
    req.user = auth.verifyToken(header.slice(7));
    next();
  } catch (e) {
    next(e);
  }
};

/** Requires the authenticated user to be an admin. Must run after `authenticate`. */
export const requireAdmin = (req: Request, _res: Response, next: NextFunction) =>
  req.user?.role === 'ADMIN' ? next() : next(forbidden('Admin access required'));
