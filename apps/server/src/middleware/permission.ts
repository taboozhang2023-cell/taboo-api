import type { NextFunction, Request, Response } from 'express';
import { hasPermission, type PermissionAction } from '../lib/permissions';
import { forbidden } from '../lib/errors';

export function requirePermission(action: PermissionAction, subject: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const auth = req.auth;
    if (!auth) {
      next(forbidden());
      return;
    }
    if (auth.type === 'admin' && auth.roleCode === 'super-admin') {
      next();
      return;
    }
    if (hasPermission(auth.permissions as never, action, subject)) {
      next();
      return;
    }
    next(forbidden());
  };
}
