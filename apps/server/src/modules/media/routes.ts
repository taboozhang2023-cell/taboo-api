import { Router } from 'express';
import multer from 'multer';
import { asyncHandler } from '../../lib/asyncHandler';
import { badRequest, forbidden } from '../../lib/errors';
import { hasPermission, type PermissionAction } from '../../lib/permissions';
import { requireAuth } from '../../middleware/auth';
import { registry } from '../../registry';
import { env } from '../../config/env';
import * as svc from './service';

export const mediaRouter = Router();

mediaRouter.use(requireAuth);

// 空间存在性校验（媒体全部按空间隔离）
mediaRouter.use((req, _res, next) => {
  if (!registry.spaceByPrefix(spaceOf(req))) {
    next(forbidden('空间不存在'));
    return;
  }
  next();
});

// 内存存储配合硬性大小上限：超过 MAX_UPLOAD_SIZE_MB 的请求在传输阶段即被
// multer 中断，避免「先整块读进内存再校验」造成的内存放大风险。
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1 },
});

/** 媒体权限按空间：subject = {spacePrefix}:media */
function mediaPerm(action: PermissionAction) {
  return (req: Parameters<typeof requireAuth>[0], _res: unknown, next: (err?: unknown) => void) => {
    const auth = (req as { auth?: { type: string; roleCode?: string; permissions?: unknown[] | null } }).auth;
    if (!auth) return next(forbidden());
    if (auth.type === 'admin' && auth.roleCode === 'super-admin') return next();
    const prefix = spaceOf(req);
    if (hasPermission(auth.permissions as never, action, `${prefix}:media`)) return next();
    next(forbidden());
  };
}

function spaceOf(req: unknown): string {
  const q = req as { query?: Record<string, unknown>; body?: Record<string, unknown> };
  const v = q.query?.spacePrefix ?? q.body?.spacePrefix;
  return typeof v === 'string' && v ? v : 'default';
}

// ===== 文件夹 =====
mediaRouter.get(
  '/folders',
  mediaPerm('read'),
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.listFolders(spaceOf(req)) });
  }),
);

mediaRouter.post(
  '/folders',
  mediaPerm('create'),
  asyncHandler(async (req, res) => {
    const folder = await svc.createFolder(req.body?.name, req.body?.parentId ?? null, spaceOf(req));
    res.status(201).json({ data: folder });
  }),
);

mediaRouter.put(
  '/folders/:id',
  mediaPerm('update'),
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.renameFolder(Number(req.params.id), req.body?.name, spaceOf(req)) });
  }),
);

mediaRouter.delete(
  '/folders/:id',
  mediaPerm('delete'),
  asyncHandler(async (req, res) => {
    await svc.deleteFolder(Number(req.params.id), spaceOf(req));
    res.json({ data: { ok: true } });
  }),
);

// ===== 文件 =====
mediaRouter.get(
  '/',
  mediaPerm('read'),
  asyncHandler(async (req, res) => {
    const folderId = req.query.folderId === undefined ? undefined : req.query.folderId === 'null' ? null : Number(req.query.folderId);
    const data = await svc.listFiles({
      spacePrefix: spaceOf(req),
      folderId,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
    });
    res.json({ data });
  }),
);

mediaRouter.get(
  '/config',
  mediaPerm('read'),
  asyncHandler(async (_req, res) => {
    res.json(await svc.mediaConfig());
  }),
);

mediaRouter.post(
  '/upload',
  mediaPerm('create'),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest('未接收到文件');
    const folderId = req.body?.folderId ? Number(req.body.folderId) : null;
    const file = await svc.saveUpload(
      {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        buffer: req.file.buffer,
      },
      folderId,
      spaceOf(req),
      Number((req as { auth?: { userId?: number } }).auth!.userId),
    );
    res.status(201).json({ data: file });
  }),
);

mediaRouter.post(
  '/batch-move',
  mediaPerm('update'),
  asyncHandler(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number) : [];
    if (!ids.length) throw badRequest('请选择要移动的文件');
    res.json({ data: await svc.batchMove(ids, req.body?.folderId ?? null, spaceOf(req)) });
  }),
);

mediaRouter.get(
  '/:id',
  mediaPerm('read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      const ids = String(req.params.id).split(',').map((s) => Number(s)).filter((n) => !Number.isNaN(n));
      res.json({ data: await svc.getFilesByIds(ids, spaceOf(req)) });
      return;
    }
    res.json({ data: await svc.getFile(id, spaceOf(req)) });
  }),
);

mediaRouter.put(
  '/:id',
  mediaPerm('update'),
  asyncHandler(async (req, res) => {
    res.json({ data: await svc.updateFile(Number(req.params.id), req.body, spaceOf(req)) });
  }),
);

mediaRouter.delete(
  '/:id',
  mediaPerm('delete'),
  asyncHandler(async (req, res) => {
    await svc.deleteFile(Number(req.params.id), spaceOf(req));
    res.json({ data: { ok: true } });
  }),
);
