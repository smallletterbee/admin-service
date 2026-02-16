import { Request, Response, NextFunction } from 'express';
import { ErrorCodes } from '../types/errors';

export interface AdminRequest extends Request {
  adminId?: string;
  isAdmin?: boolean;
}

export const requireAdmin = (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): void => {
  const adminId = req.headers['x-admin-id'] as string;
  const isAdmin = req.headers['x-is-admin'] as string;

  if (!adminId) {
    res.status(401).json({
      success: false,
      error: {
        code: ErrorCodes.UNAUTHORIZED,
        message: 'Admin ID required'
      }
    });
    return;
  }

  if (isAdmin !== 'true') {
    res.status(403).json({
      success: false,
      error: {
        code: ErrorCodes.FORBIDDEN,
        message: 'Admin role required'
      }
    });
    return;
  }

  req.adminId = adminId;
  req.isAdmin = true;
  next();
};
