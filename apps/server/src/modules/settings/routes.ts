import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';

export const settingsRouter = Router();

settingsRouter.use(requireAuth);

settingsRouter.get(
  '/',
  requirePermission('read', 'settings'),
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.getAllSettings() });
  }),
);

settingsRouter.put(
  '/:key',
  requirePermission('update', 'settings'),
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.updateSetting(req.params.key, req.body?.value) });
  }),
);

settingsRouter.put(
  '/profile/me',
  requirePermission('update', 'users'),
  asyncHandler(async (req, res) => {
    const user = await svc.updateProfile(Number(req.auth!.userId), req.body);
    res.json({ data: { ok: true, username: user.username, email: user.email, phone: user.phone, avatarMediaId: user.avatar_media_id } });
  }),
);
