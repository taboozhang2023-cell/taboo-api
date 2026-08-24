import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';
import type { Actor } from './service';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get(
  '/',
  requirePermission('read', 'users'),
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.listUsers() });
  }),
);

usersRouter.post(
  '/',
  requirePermission('create', 'users'),
  asyncHandler(async (req, res) => {
    const actor: Actor = { userId: Number(req.auth!.userId), roleCode: req.auth!.roleCode || '', username: (req.user?.username as string) ?? null };
    res.status(201).json({ data: await svc.createUser(req.body, actor) });
  }),
);

usersRouter.put(
  '/:id',
  requirePermission('update', 'users'),
  asyncHandler(async (req, res) => {
    const actor: Actor = { userId: Number(req.auth!.userId), roleCode: req.auth!.roleCode || '', username: (req.user?.username as string) ?? null };
    res.json({ data: await svc.updateUser(Number(req.params.id), req.body, actor) });
  }),
);

usersRouter.delete(
  '/:id',
  requirePermission('delete', 'users'),
  asyncHandler(async (req, res) => {
    const actor: Actor = { userId: Number(req.auth!.userId), roleCode: req.auth!.roleCode || '', username: (req.user?.username as string) ?? null };
    await svc.deleteUser(Number(req.params.id), Number(req.auth!.userId), actor);
    res.json({ data: { ok: true } });
  }),
);

usersRouter.post(
  '/:id/reset-password',
  requirePermission('update', 'users'),
  asyncHandler(async (req, res) => {
    const actor: Actor = { userId: Number(req.auth!.userId), roleCode: req.auth!.roleCode || '', username: (req.user?.username as string) ?? null };
    await svc.resetPassword(Number(req.params.id), req.body?.password, actor);
    res.json({ data: { ok: true } });
  }),
);
