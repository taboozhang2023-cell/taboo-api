import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';
import { writeAudit } from '../../lib/audit';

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
    const value = req.body?.value;
    await svc.updateSetting(req.params.key, value);
    await writeAudit(
      { userId: req.auth!.userId ?? null, username: (req.user?.username as string) ?? null },
      'settings-update',
      'settings',
      req.params.key,
      { value },
    );
    res.json({ data: { key: req.params.key, value } });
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
