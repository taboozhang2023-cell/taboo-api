import type { Express, Request, Response } from 'express';
import { registry, type LoadedContentType } from '../../registry';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { hasPermission, type PermissionAction } from '../../lib/permissions';
import { forbidden, notFound } from '../../lib/errors';
import * as svc from './service';

function ctxOf(req: Request): svc.Ctx {
  const populateRaw = req.query.populate;
  const populate =
    populateRaw === '*' || populateRaw === 'true'
      ? ['*']
      : typeof populateRaw === 'string'
        ? populateRaw.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
  return {
    stripPrivate: req.auth?.type === 'api-token',
    populate,
    // 回收站内容仅管理员可见，API 令牌传 withDeleted 无效
    withDeleted: req.auth?.type === 'admin' && req.query.withDeleted === 'true',
    isAdmin: req.auth?.type === 'admin',
    userId: req.auth?.userId ?? null,
    username: (req.user?.username as string) ?? null,
  };
}

function checkPerm(req: Request, action: PermissionAction, ct: LoadedContentType): void {
  const auth = req.auth;
  if (!auth) throw forbidden();
  if (auth.type === 'admin' && auth.roleCode === 'super-admin') return;
  if (hasPermission(auth.permissions as never, action, ct.subject)) return;
  throw forbidden();
}

/** 按 URL 中的空间前缀 + 集合/单数名实时解析内容类型（支持运行时新建的空间/类型） */
function resolveType(req: Request): LoadedContentType | null {
  const space = registry.spaceByPrefix(req.params.space);
  if (!space) return null;
  const col = req.params.collection;
  const inSpace = registry.typesInSpace(space.id);
  return (
    inSpace.find((t) => t.kind === 'collectionType' && t.pluralName === col) ||
    inSpace.find((t) => t.kind === 'singleType' && t.singularName === col) ||
    inSpace.find((t) => t.kind === 'collectionType' && t.singularName === col) ||
    null
  );
}

export function registerContentRoutes(app: Express): void {
  // 集合列表 / 创建 / 单一类型 GET·PUT（2 段）
  app.all(
    '/api/:space/:collection',
    requireAuth,
    asyncHandler(async (req: Request, res: Response) => {
      const ct = resolveType(req);
      if (!ct) throw notFound('接口不存在');
      const ctx = ctxOf(req);
      if (req.method === 'GET') {
        checkPerm(req, 'read', ct);
        if (ct.kind === 'singleType') res.json({ data: await svc.getSingle(ct, ctx) });
        else res.json(await svc.listRecords(ct, req.query as Record<string, unknown>, ctx));
        return;
      }
      if (req.method === 'POST' && ct.kind === 'collectionType') {
        checkPerm(req, 'create', ct);
        res.status(201).json({ data: await svc.createRecord(ct, req.body || {}, ctx) });
        return;
      }
      if (req.method === 'PUT' && ct.kind === 'singleType') {
        // 首次落库视为「新建」，要求 create；已有记录的更新才要求 update
        const exists = await svc.singleExists(ct);
        checkPerm(req, exists ? 'update' : 'create', ct);
        res.json({ data: await svc.upsertSingle(ct, req.body || {}, ctx) });
        return;
      }
      throw notFound('接口不存在');
    }),
  );

  // 集合详情 / 更新 / 删除（3 段，id 支持 documentId 或数字 id）
  app.all(
    '/api/:space/:collection/:id',
    requireAuth,
    asyncHandler(async (req: Request, res: Response) => {
      const ct = resolveType(req);
      if (!ct || ct.kind !== 'collectionType') throw notFound('接口不存在');
      const ctx = ctxOf(req);
      if (req.method === 'GET') {
        checkPerm(req, 'read', ct);
        res.json({ data: await svc.getRecord(ct, req.params.id, ctx) });
        return;
      }
      if (req.method === 'PUT') {
        checkPerm(req, 'update', ct);
        res.json({ data: await svc.updateRecord(ct, req.params.id, req.body || {}, ctx) });
        return;
      }
      if (req.method === 'DELETE') {
        checkPerm(req, 'delete', ct);
        // 彻底删除（跳过回收站）仅限管理员
        const force = req.auth?.type === 'admin' && req.query.force === 'true';
        await svc.deleteRecord(ct, req.params.id, ctx, force);
        res.json({ data: { id: req.params.id, deleted: true } });
        return;
      }
      throw notFound('接口不存在');
    }),
  );

  // 管理动作：publish / unpublish / restore（仅管理员）
  app.all(
    '/api/:space/:collection/:id/:action',
    requireAuth,
    asyncHandler(async (req: Request, res: Response) => {
      if (req.method !== 'POST') throw notFound('接口不存在');
      const ct = resolveType(req);
      if (!ct || ct.kind !== 'collectionType') throw notFound('接口不存在');
      if (req.auth?.type !== 'admin') throw forbidden('该操作仅限管理员');
      checkPerm(req, 'update', ct);
      const ctx = ctxOf(req);
      switch (req.params.action) {
        case 'publish':
          res.json({ data: await svc.setPublished(ct, req.params.id, true, ctx) });
          return;
        case 'unpublish':
          res.json({ data: await svc.setPublished(ct, req.params.id, false, ctx) });
          return;
        case 'restore':
          res.json({ data: await svc.restoreRecord(ct, req.params.id, ctx) });
          return;
        default:
          throw notFound('接口不存在');
      }
    }),
  );
}
