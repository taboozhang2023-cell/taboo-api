import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import { hasPermission } from '../../lib/permissions';
import * as svc from './service';

export const spacesRouter = Router();

spacesRouter.use(requireAuth);

// 空间切换器专用：按当前用户权限返回可访问空间（无需 content-types 权限）
spacesRouter.get(
  '/accessible',
  asyncHandler(async (req, res) => {
    const auth = req.auth!;
    const canSeeAll =
      auth.type === 'admin' &&
      (auth.roleCode === 'super-admin' || hasPermission(auth.permissions as never, 'read', 'content-types'));
    res.json({ data: canSeeAll ? svc.listSpaces() : svc.accessibleSpaces(auth.permissions) });
  }),
);

spacesRouter.get(
  '/',
  requirePermission('read', 'content-types'),
  asyncHandler(async (_req, res) => {
    res.json({ data: svc.listSpaces() });
  }),
);

spacesRouter.post(
  '/',
  requirePermission('create', 'content-types'),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await svc.createSpace(req.body) });
  }),
);

spacesRouter.post(
  '/:id/example',
  requirePermission('create', 'content-types'),
  asyncHandler(async (req, res) => {
    const ct = await svc.scaffoldBasicExample(Number(req.params.id));
    res.status(201).json({ data: ct });
  }),
);

spacesRouter.put(
  '/:id',
  requirePermission('update', 'content-types'),
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.updateSpace(Number(req.params.id), req.body) });
  }),
);

spacesRouter.delete(
  '/:id',
  requirePermission('delete', 'content-types'),
  asyncHandler(async (req, res) => {
    await svc.deleteSpace(Number(req.params.id));
    res.json({ data: { ok: true } });
  }),
);
