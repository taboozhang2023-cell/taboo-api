#!/usr/bin/env node
/**
 * 生成「干净基础版」项目（无示例类型 / 无 demo.sql 数据 / 无 frontend-blog）。
 * 用法：node scripts/create-clean.mjs my-cms
 * 未来可通过 npx taboo-cms@latest create <项目名> 提供同样的能力。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const target = process.argv[2] || 'my-cms';
const dest = path.resolve(process.cwd(), target);

if (fs.existsSync(dest) && fs.readdirSync(dest).length > 0) {
  console.error(`❌ 目标目录 ${target} 已存在且非空`);
  process.exit(1);
}

const IGNORE = /node_modules|\/dist\/|\/data\/|\/uploads\/|\.git|\.wrangler|\.astro|frontend-blog|demo\.sql|package-lock\.json|\.pnpm-store/;

const filter = (src) => {
  const p = src.replace(/\\/g, '/');
  return !IGNORE.test(p);
};

const items = ['package.json', 'pnpm-workspace.yaml', '.gitignore', 'Dockerfile', 'docker-compose.yml', 'README.md', 'apps', 'packages'];
for (const item of items) {
  const src = path.join(ROOT, item);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(dest, item), { recursive: true, filter });
}

// 干净版 .env：sqlite + 不创建示例
const envExample = path.join(ROOT, 'apps/server/.env.example');
const envPath = path.join(dest, 'apps/server/.env');
if (fs.existsSync(envExample)) {
  let env = fs.readFileSync(envExample, 'utf8');
  env = env.replace(/^DATABASE_CLIENT=.*$/m, 'DATABASE_CLIENT=sqlite');
  env += '\n# 干净版：不创建示例内容/示例类型\nSEED_EXAMPLES=false\nSEED_BLOG=false\n';
  fs.writeFileSync(envPath, env);
}

// 重命名根包名
const pkgPath = path.join(dest, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.name = target.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

console.log(`✅ 已生成干净基础版：${dest}`);
console.log('');
console.log('下一步：');
console.log(`  cd ${target}`);
console.log('  pnpm install');
console.log('  pnpm dev       # 后端 http://localhost:1337  前端 http://localhost:5173');
console.log('');
console.log('默认账号：admin / Admin@123456（首次登录强制改密）');
console.log('首次进入请先创建「空间（文件夹）」，再在空间里构建内容类型。');
console.log('未来可通过 npx taboo-cms@latest create <项目名> 生成同样的干净版。');
