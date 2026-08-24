import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';

export const apiTokensRouter = Router();

apiTokensRouter.use(requireAuth);

apiTokensRouter.get(
  '/',
  requirePermission('read', 'api-tokens'),
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.listTokens() });
  }),
);

apiTokensRouter.post(
  '/',
  requirePermission('create', 'api-tokens'),
  asyncHandler(async (req, res) => {
    const created = await svc.createToken(req.body, Number(req.auth!.userId));
    res.status(201).json({ data: created });
  }),
);

apiTokensRouter.delete(
  '/:id',
  requirePermission('delete', 'api-tokens'),
  asyncHandler(async (req, res) => {
    await svc.revokeToken(Number(req.params.id));
    res.json({ data: { ok: true } });
  }),
);
