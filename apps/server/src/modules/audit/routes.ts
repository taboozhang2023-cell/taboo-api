import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';

export const auditRouter = Router();

auditRouter.use(requireAuth);

auditRouter.get(
  '/',
  requirePermission('read', 'settings'),
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    res.json(
      await svc.listLogs({
        page: Number(q.page) || 1,
        pageSize: Number(q.pageSize) || 20,
        action: q.action,
        subject: q.subject,
        username: q.username,
      }),
    );
  }),
);
