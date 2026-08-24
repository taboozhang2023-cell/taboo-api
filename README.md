# 简化版内容管理器后台（仿 Strapi）

一个功能完整的**无头 CMS（Headless CMS）+ 内容管理器后台**，对标 Strapi 的核心能力，去掉高级功能、只保留精华。界面统一中文，保存即发布。

## 功能特性

- **账号登录**：账号（用户名/邮箱/手机号）密码登录、记住我（7 天免登录）、不提供注册、默认管理员首次登录强制改密。
- **多前端管理（空间）**：新建空间 = 新建 API 前缀（`/api/blog/...`、`/api/other/...`）；内容类型、媒体、权限全部按空间隔离；角色可只授权某个空间（`blog:*`）。
- **Strapi 5 兼容**：内置 `documentId`（ULID）、`publishedAt`（发布标记，API 只返回已发布）、软删除（回收站 + `?withDeleted=true`）；查询支持 `$or` / `$containsi` / 关系嵌套筛选（`filters[category][documentId][$eq]`）；Blocks 字段类型（Strapi Blocks JSON）；自带 Astro 博客前端对接示例。
- **首页 Dashboard**：用户信息、统计卡片、条目分布/增长趋势/媒体占比、各空间内容占比、API 调用统计、最近条目与上传。
- **内容构建器**：集合类型 / 单一类型 / 组件；字段类型（短文本、长文本、富文本、**Blocks**、数字、布尔、日期、邮箱、密码、UID、枚举、媒体、关系、JSON、组件）；关系 1:1 / 1:N / N:M（可跨空间）；高级选项（必填、唯一、私有）；每类型可开关「发布标记」「软删除」；类型克隆（跨空间）；保存后自动建库建表 / 改表。
- **内容管理器**：CRUD、搜索/排序/分页/批量删除、**可视化筛选器**、发布/取消发布、**回收站**（恢复/彻底删除）、列表列配置、documentId 展示。
- **媒体库**：按空间隔离、文件夹、列表/网格、上传图片/视频/文件、缩略图、大小与类型限制、**批量移动**。
- **设置**：角色与权限矩阵（**按空间分组，行/列/整体全选**）、用户管理、API 令牌、**审计日志**、媒体库配置、个人界面、修改密码、深浅色外观。
- **对外内容 API**：每个类型自动生成 REST 接口，`filters` / `sort` / `pagination` / `populate` 查询，私有字段过滤，按空间+类型权限控制。
- **API 文档**：按空间生成 OpenAPI 3.1 + 字段示例值，Scalar 渲染，暗色与在线调试。

## 学习文档

新手请从 [docs/新手教程.md](docs/新手教程.md) 开始，还有 [多前端与空间](docs/多前端空间.md)、[Strapi 5 兼容与 blog 对接](docs/Strapi5兼容与blog对接.md)、[API 参考](docs/API参考.md)。

## npx 干净基础版

```bash
node scripts/create-clean.mjs my-cms   # 生成无示例的干净基础版
# 未来：npx taboo-cms@latest create my-cms
cd my-cms && pnpm install && pnpm dev
```

干净版不创建任何示例类型/示例数据（`SEED_EXAMPLES=false`、`SEED_BLOG=false`），只有默认空间 + 管理员账号。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS + TanStack Query + Zustand + Recharts + TipTap |
| 后端 | Node.js + TypeScript + Express + Knex + zod + jsonwebtoken + bcryptjs + multer + sharp |
| 数据库 | SQLite（默认）/ MySQL / PostgreSQL |
| 文档 | OpenAPI 3.1 + Scalar |

## 环境要求

- Node.js ≥ 22
- pnpm ≥ 9

## 安装

```bash
pnpm install
```

> 若使用 pnpm 10+，原生依赖构建脚本会被拦截，需在 `package.json` 中已配置的 `pnpm.onlyBuiltDependencies` 白名单（本仓库已配置 `better-sqlite3`）。

## 开发环境启动

```bash
# 复制环境变量
cp apps/server/.env.example apps/server/.env

# 同时启动前后端（后端 1337，前端 5173）
pnpm dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:1337
- API 文档：http://localhost:1337/docs

## 生产环境启动

```bash
pnpm --filter @taboo/admin build   # 构建前端
pnpm start                          # 启动服务（自动托管前端）
```

访问 http://localhost:1337 即可（后端同时托管前端静态资源与 API）。

## 环境变量（apps/server/.env）

| 变量 | 说明 | 默认值 |
|---|---|---|
| `PORT` / `HOST` | 服务端口与监听地址 | `1337` / `0.0.0.0` |
| `DATABASE_CLIENT` | `sqlite` / `mysql` / `postgres` | `sqlite` |
| `DATABASE_FILENAME` | SQLite 文件路径 | `./data/taboo.sqlite` |
| `DATABASE_HOST/PORT/NAME/USER/PASSWORD` | MySQL/PostgreSQL 连接 | - |
| `JWT_SECRET` | JWT 密钥 | - |
| `JWT_ACCESS_EXPIRES` / `JWT_REFRESH_EXPIRES` | token 有效期 | `2h` / `7d` |
| `UPLOAD_DIR` / `MAX_UPLOAD_SIZE_MB` | 上传目录与大小上限 | `./uploads` / `20` |
| `ADMIN_USERNAME/PASSWORD/EMAIL` | 初始管理员（仅首次 seed） | `admin` / `Admin@123456` |

## Docker 部署

```bash
docker compose up -d
```

访问 http://localhost:1337 。compose 内附 MySQL / PostgreSQL 服务示例（取消注释即可）。

## 项目结构

```
apps/
  admin/      # 前端 React SPA
  server/     # 后端 Express API（uploads/ 为媒体存储）
packages/
  shared/     # 前后端共享类型（字段类型枚举、DTO）
```

## 默认账号

- 用户名：`admin`
- 密码：`Admin@123456`

首次登录会强制要求修改密码。

## 对外 API 示例

1. 在「设置 → API 令牌」创建一个令牌（继承超级管理员角色）。
2. 调用：

```bash
curl -H "Authorization: Bearer <token>" http://localhost:1337/api/articles?populate=*
curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"title":"你好","status":"已发布"}' http://localhost:1337/api/articles
```

## 三库实测结论

已在 SQLite、MySQL、PostgreSQL 三个数据库上完成真实启动 + CRUD 实测（动态建表、一对多 / 多对多关系、私有字段过滤、API 令牌鉴权），并写入测试数据：

| 数据库 | 连接信息 | 实测结果 |
|---|---|---|
| SQLite | 默认（`./data/taboo.sqlite`） | ✅ v2 全新库验证：空间 / documentId / publishedAt / 软删除 / blog demo.sql 导入全部通过 |
| MySQL | `localhost:3306/taboo`（root / root） | ✅ v2 回归：空间隔离、权限、软删除/回收站、审计、按空间 OpenAPI 全部通过 |
| PostgreSQL | `localhost:5432/taboo`（postgres） | ✅ v2 回归通过：空间 / demo.sql 导入 / `$or`+`$containsi`（大写字段）/ 关系 documentId 筛选 / 软删除回收站 / 审计日志 / 按空间 OpenAPI（另修复了 PG 标识符大小写与 count 聚合两个跨库问题） |

**跨库注意**：knex 的 `insert()` 返回值在三库下不一致——MySQL / SQLite 返回 `[id]`，PostgreSQL 需 `.returning('id')`。本项目统一用 `apps/server/src/lib/db.ts` 的 `insertAndGetId()` 封装，保证三库行为一致。

## 常见问题

- **换数据库**：修改 `DATABASE_CLIENT` 及对应连接信息后重启，首次启动会自动建表与 seed。
- **私有字段**：标记为「私有」的字段在对外 API 中不返回、不接收；后台管理仍可见可编辑。
- **组件**：组件不建表，以 JSON 内嵌在父类型字段中。
