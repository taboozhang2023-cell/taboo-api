import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export type DbClient = 'sqlite' | 'mysql' | 'postgres';

export const env = {
  port: parseInt(process.env.PORT || '1337', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  dbClient: (process.env.DATABASE_CLIENT || 'sqlite') as DbClient,
  dbFilename: process.env.DATABASE_FILENAME || './data/taboo.sqlite',
  dbHost: process.env.DATABASE_HOST || '127.0.0.1',
  dbPort: parseInt(process.env.DATABASE_PORT || '', 10) || 0,
  dbName: process.env.DATABASE_NAME || 'taboo',
  dbUser: process.env.DATABASE_USER || 'root',
  dbPassword: process.env.DATABASE_PASSWORD || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '2h',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  maxUploadMb: parseInt(process.env.MAX_UPLOAD_SIZE_MB || '20', 10),
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@123456',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@example.com',
  /** 是否写入示例内容类型（默认 true；干净版设为 false） */
  seedExamples: process.env.SEED_EXAMPLES !== 'false',
  /** 是否创建 blog 空间并导入 demo.sql（默认 true；干净版设为 false） */
  seedBlog: process.env.SEED_BLOG !== 'false',
  rootDir: path.resolve(__dirname, '../..'),
};

export function resolvePath(p: string): string {
  if (path.isAbsolute(p)) return p;
  return path.resolve(env.rootDir, p);
}
