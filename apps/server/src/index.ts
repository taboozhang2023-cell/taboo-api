import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { apiReference } from '@scalar/express-api-reference';
import { env, resolvePath } from './config/env';
import { ensureSystemSchema } from './db/schema';
import { ensureV2Migration } from './db/migrate-v2';
import { seed } from './db/seed';
import { registry } from './registry';
import { seedExampleTypes } from './db/example-types';
import { seedBlog } from './db/seed-blog';
import { backfillContentIndexes } from './db/backfill-indexes';
import { notFoundHandler, errorHandler } from './middleware/error';
import { authRouter } from './modules/auth/routes';
import { usersRouter } from './modules/users/routes';
import { rolesRouter } from './modules/roles/routes';
import { apiTokensRouter } from './modules/api-tokens/routes';
import { spacesRouter } from './modules/spaces/routes';
import { contentTypesRouter } from './modules/content-types/routes';
import { mediaRouter } from './modules/media/routes';
import { settingsRouter } from './modules/settings/routes';
import { dashboardRouter } from './modules/dashboard/routes';
import { auditRouter } from './modules/audit/routes';
import { registerContentRoutes } from './modules/content/routes';
import { buildOpenApi } from './modules/documentation/spec';

async function main(): Promise<void> {
  await ensureSystemSchema();
  await seed();
  await ensureV2Migration();
  await registry.load();
  if (env.seedExamples) await seedExampleTypes();
  if (env.seedBlog) await seedBlog();
  await registry.load();
  await backfillContentIndexes();

  fs.mkdirSync(resolvePath(env.uploadDir), { recursive: true });

  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use('/uploads', express.static(resolvePath(env.uploadDir)));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

  // 后台管理接口
  app.use('/api/admin/auth', authRouter);
  app.use('/api/admin/users', usersRouter);
  app.use('/api/admin/roles', rolesRouter);
  app.use('/api/admin/api-tokens', apiTokensRouter);
  app.use('/api/admin/spaces', spacesRouter);
  app.use('/api/admin/content-types', contentTypesRouter);
  app.use('/api/admin/media', mediaRouter);
  app.use('/api/admin/settings', settingsRouter);
  app.use('/api/admin/dashboard', dashboardRouter);
  app.use('/api/admin/audit-logs', auditRouter);

  // API 文档（支持按空间）
  app.get('/openapi.json', (_req, res) => res.json(buildOpenApi()));
  app.get('/openapi/:space.json', (req, res) => res.json(buildOpenApi(req.params.space)));
  app.use('/docs', (req: Request, res: Response, next: NextFunction) => {
    const space = typeof req.query.space === 'string' ? req.query.space : undefined;
    const url = space ? `/openapi/${space}.json` : '/openapi.json';
    (apiReference({ spec: { url } }) as unknown as express.RequestHandler)(req, res, next);
  });

  // 动态内容 API（放在 /api/admin 之后注册，避免路由冲突）
  registerContentRoutes(app);

  // 生产环境：服务构建好的前端
  const adminDist = path.resolve(env.rootDir, '../admin/dist');
  if (fs.existsSync(adminDist)) {
    app.use(express.static(adminDist));
    app.get('*', (req, res, next) => {
      if (
        req.path.startsWith('/api') ||
        req.path.startsWith('/uploads') ||
        req.path.startsWith('/docs') ||
        req.path.startsWith('/openapi')
      ) {
        next();
        return;
      }
      res.sendFile(path.join(adminDist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.listen(env.port, env.host, () => {
    // eslint-disable-next-line no-console
    console.log(`✅ 服务已启动: http://localhost:${env.port}  (数据库: ${env.dbClient})`);
  });
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('启动失败:', e);
  process.exit(1);
});
