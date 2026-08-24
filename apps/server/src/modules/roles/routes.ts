import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';
import type { Actor } from './service';

export const rolesRouter = Router();

rolesRouter.use(requireAuth);

rolesRouter.get(
  '/',
  requirePermission('read', 'roles'),
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.listRoles() });
  }),
);

rolesRouter.get(
  '/permission-subjects',
  requirePermission('read', 'roles'),
  asyncHandler(async (_req, res) => {
    res.json({ data: svc.permissionSubjects() });
  }),
);

rolesRouter.post(
  '/',
  requirePermission('create', 'roles'),
  asyncHandler(async (req, res) => {
    const actor: Actor = { userId: req.auth!.userId, roleCode: req.auth!.roleCode || '', username: (req.user?.username as string) ?? null };
    res.status(201).json({ data: await svc.createRole(req.body, actor) });
  }),
);

rolesRouter.put(
  '/:id',
  requirePermission('update', 'roles'),
  asyncHandler(async (req, res) => {
    const actor: Actor = { userId: req.auth!.userId, roleCode: req.auth!.roleCode || '', username: (req.user?.username as string) ?? null };
    res.json({ data: await svc.updateRole(Number(req.params.id), req.body, actor) });
  }),
);

rolesRouter.delete(
  '/:id',
  requirePermission('delete', 'roles'),
  asyncHandler(async (req, res) => {
    await svc.deleteRole(Number(req.params.id));
    res.json({ data: { ok: true } });
  }),
);
