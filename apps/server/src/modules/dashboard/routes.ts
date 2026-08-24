import type { Request } from 'express';
import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { hasPermission, type Permission } from '../../lib/permissions';
import { registry } from '../../registry';
import * as svc from './service';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

/** 数据可见范围：超管/全权/有构建器读权限 → 全部空间；否则按权限涉及的空间过滤 */
interface DashScope {
  allSpace: boolean;
  spaceIds: number[];
}

function scopeOf(req: Request): svc.DashScope {
  const auth = req.auth!;
  if (auth.type === 'admin' && auth.roleCode === 'super-admin') return { allSpace: true, spaceIds: [] };
  const perms = auth.permissions as Permission[] | null | undefined;
  if (perms === null) return { allSpace: true, spaceIds: [] };
  if (hasPermission(perms as never, 'read', 'content-types')) return { allSpace: true, spaceIds: [] };
  const ids = new Set<number>();
  if (Array.isArray(perms)) {
    for (const p of perms) {
      const subject = typeof p?.subject === 'string' ? p.subject : '';
      if (!subject.includes(':')) continue;
      // '*' 现仅通配空间级 subject，等价于全部空间
      if (subject === '*') {
        for (const s of registry.spacesList()) ids.add(s.id);
        continue;
      }
      const space = registry.spaceByPrefix(subject.split(':')[0]);
      if (space) ids.add(space.id);
    }
  }
  return { allSpace: false, spaceIds: [...ids] };
}

dashboardRouter.get(
  '/stats',
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.getStats(scopeOf(req)) });
  }),
);

dashboardRouter.get(
  '/charts',
  asyncHandler(async (req, res) => {
    const days = Number(req.query.days) || 30;
    res.json({ data: await svc.getCharts(Math.min(90, Math.max(7, days)), scopeOf(req)) });
  }),
);

dashboardRouter.get(
  '/recent',
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.getRecent(scopeOf(req)) });
  }),
);

dashboardRouter.get(
  '/spaces',
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.getSpaceStats(scopeOf(req)) });
  }),
);

dashboardRouter.get(
  '/api-usage',
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.getApiUsage(scopeOf(req)) });
  }),
);
