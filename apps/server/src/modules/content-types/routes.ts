import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import * as svc from './service';

export const contentTypesRouter = Router();

contentTypesRouter.use(requireAuth);

contentTypesRouter.get(
  '/',
  requirePermission('read', 'content-types'),
  asyncHandler(async (req, res) => {
    const kind = typeof req.query.kind === 'string' ? req.query.kind : undefined;
    const spaceId = req.query.spaceId !== undefined ? Number(req.query.spaceId) : undefined;
    res.json({ data: svc.listContentTypes(kind, spaceId) });
  }),
);

contentTypesRouter.get(
  '/:uid',
  requirePermission('read', 'content-types'),
  asyncHandler(async (req, res) => {
    res.json({ data: svc.getContentType(req.params.uid) });
  }),
);

contentTypesRouter.post(
  '/',
  requirePermission('create', 'content-types'),
  asyncHandler(async (req, res) => {
    const ct = await svc.createContentType(req.body);
    res.status(201).json({ data: ct });
  }),
);

contentTypesRouter.post(
  '/:uid/clone',
  requirePermission('create', 'content-types'),
  asyncHandler(async (req, res) => {
    const ct = await svc.cloneContentType(req.params.uid, req.body);
    res.status(201).json({ data: ct });
  }),
);

contentTypesRouter.put(
  '/:uid',
  requirePermission('update', 'content-types'),
  asyncHandler(async (req, res) => {
    const ct = await svc.updateContentType(req.params.uid, req.body);
    res.json({ data: ct });
  }),
);

contentTypesRouter.delete(
  '/:uid',
  requirePermission('delete', 'content-types'),
  asyncHandler(async (req, res) => {
    await svc.removeContentType(req.params.uid);
    res.json({ data: { ok: true } });
  }),
);
