import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import * as svc from './service';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.getStats() });
  }),
);

dashboardRouter.get(
  '/charts',
  asyncHandler(async (req, res) => {
    const days = Number(req.query.days) || 30;
    res.json({ data: await svc.getCharts(Math.min(90, Math.max(7, days))) });
  }),
);

dashboardRouter.get(
  '/recent',
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.getRecent() });
  }),
);

dashboardRouter.get(
  '/spaces',
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.getSpaceStats() });
  }),
);

dashboardRouter.get(
  '/api-usage',
  asyncHandler(async (_req, res) => {
    res.json({ data: await svc.getApiUsage() });
  }),
);
