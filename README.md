# taboo-cms

一个功能完整的**无头 CMS（Headless CMS）+ 内容管理后台**，对标 Strapi 核心能力，界面全中文，保存即发布。

- 🧱 内容构建器：集合 / 单一类型 / 组件，16 种字段类型，自动建库建表
- 🗂 多空间隔离：每个空间独立 API 前缀（/api/blog/...）、独立内容、媒体与权限
- 🔐 空间级 RBAC：角色可精确到「某空间的某操作」，超管全权
- 📡 自动 REST API：filters / sort / pagination / populate，兼容 Strapi 5 查询习惯
- 📦 开箱即用：管理后台 + Astro 博客前端示例 + OpenAPI 文档一站齐备

## 快速开始

> 要求 Node.js ≥ 20、pnpm ≥ 9

```bash
git clone https://github.com/taboozhang2023-cell/taboo-api.git
cd taboo-api
pnpm install
pnpm dev          # 并行启动 后端(1337) + 管理后台(5173) + 博客(4321)
```

打开 http://localhost:5173 ，默认管理员：

| 账号 | 密码 |
|---|---|
| `admin` | `Admin@123456` |

首次登录会强制修改密码；SQLite 数据库文件在 `apps/server/data/` 下，删掉即重置。

## 常用脚本（根目录）

| 命令 | 说明 |
|---|---|
| `pnpm dev` | 全栈并行开发 |
| `pnpm dev:server` / `pnpm dev:admin` | 单独启动后端 / 管理后台 |
| `pnpm build` | 构建全部包 |
| `pnpm typecheck` | 三包 TypeScript 类型检查 |

## 项目结构

```
taboo-api/
├── apps/
│   ├── server/         # Express + Knex API 服务（端口 1337）
│   ├── admin/          # React 管理后台（端口 5173）
│   └── frontend-blog/  # Astro 博客前端示例（端口 4321）
└── packages/
    └── shared/         # 前后端共享类型与工具（含权限判断）
```

## 环境变量（apps/server）

全部有默认值，本地开发零配置即可跑起来。

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `1337` | 服务端口 |
| `DATABASE_CLIENT` | `sqlite` | `sqlite` / `mysql` / `postgres` |
| `DATABASE_FILENAME` | `./data/taboo.sqlite` | SQLite 文件路径 |
| `DATABASE_HOST` 等 | - | MySQL / PostgreSQL 连接参数 |
| `JWT_SECRET` | `dev-secret-change-me` | **生产环境务必修改** |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | `admin` / `Admin@123456` | 初始管理员 |
| `SEED_EXAMPLES` / `SEED_BLOG` | `true` | 是否注入示例数据（Docker 生产镜像默认关闭） |
| `MAX_UPLOAD_SIZE_MB` | `20` | 上传大小上限 |

## 权限模型速览

- 超管角色（super-admin）：`permissions = null` 表示全部权限
- 空间级权限：`{空间}:*` 授予整个空间，`{空间}:media` 只授媒体
- 系统模块：`settings` / `users` / `roles` / `api-tokens` / `content-types` 需显式授权
- 判定逻辑统一收敛在 [`packages/shared/src/index.ts`](packages/shared/src/index.ts)，前后端共享同一实现

## 安全特性

登录防暴力破解（IP + 账号双维度限流锁定）、改密/重置后旧令牌立即失效、角色/用户/令牌/设置操作全量审计日志、API 令牌支持全权绑定或自定义权限。

## Docker

```bash
docker compose up -d --build
```

生产镜像默认不注入演示数据（需要时显式设置 `SEED_EXAMPLES=true`）。

## 更多文档

- [新手教程](docs/新手教程.md)
- [多前端与空间](docs/多前端空间.md)
- [Strapi 5 兼容与 blog 对接](docs/Strapi5兼容与blog对接.md)
- [API 参考](docs/API参考.md)

## 许可证

[MIT](LICENSE)
