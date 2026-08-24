import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';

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
    res.status(201).json({ data: await svc.createUser(req.body) });
  }),
);

usersRouter.put(
  '/:id',
  requirePermission('update', 'users'),
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.updateUser(Number(req.params.id), req.body) });
  }),
);

usersRouter.delete(
  '/:id',
  requirePermission('delete', 'users'),
  asyncHandler(async (req, res) => {
    await svc.deleteUser(Number(req.params.id), Number(req.auth!.userId));
    res.json({ data: { ok: true } });
  }),
);

usersRouter.post(
  '/:id/reset-password',
  requirePermission('update', 'users'),
  asyncHandler(async (req, res) => {
    await svc.resetPassword(Number(req.params.id), req.body?.password);
    res.json({ data: { ok: true } });
  }),
);
