# Strapi 5 兼容与 blog 对接

本项目自带一个 **Astro 博客前端**（`apps/frontend-blog`），它原本对接 Strapi 5。我们已让后端**兼容 Strapi 5 的接口习惯**，并把博客接入了 `blog` 空间。

## 后端兼容了哪些 Strapi 5 习惯

- 记录带 `documentId`（26 位 ULID），详情路由支持 `/api/{空间}/{类型}/{documentId}`，也兼容数字 id
- 内置 `publishedAt`：null = 草稿，非 null = 已发布；**对外 API 只返回已发布**；后台可发布/取消发布
- 查询参数：
  - `filters[$or][0][Title][$containsi]=词`
  - `filters[category][documentId][$eq]=xxx`（按关系字段筛选）
  - `filters[Slug][$eq]=about`
  - `sort=publishedAt:desc`
  - `populate=*`
- 响应结构 `{ data, meta:{ pagination } }`（与 Strapi 5 一致）
- 媒体 populate 输出 Strapi 结构：`url`、`formats.thumbnail.url`
- 字段名允许大写开头（`Title`、`Excerpt` 等，与 Strapi 一致）
- 新增 **Blocks 字段类型**：存 Strapi Blocks JSON，前端可用 `@strapi/blocks-react-renderer` 直接渲染

## 内置 blog 空间（已预置）

首次启动会自动创建 `blog` 空间和以下类型（字段名对齐博客前端）：

| 类型 | 字段 |
|---|---|
| 文章 articles | Title、Excerpt、Content(Blocks)、category、tags |
| 分类 categories | Name、CoverImage(媒体) |
| 标签 tags | Name |
| 菜单 menus | name、href、icon、sort |
| 页面 pages | Title、Slug、Content(Blocks) |
| 全局设置 global-setting（单一类型） | SiteName、SiteDescription、AuthorName、AuthorAvatar |

并会从 `apps/frontend-blog/demo.sql`（你之前的 Strapi 5 数据导出）**导入真实文章/分类/标签/菜单/页面**（仅已发布版本）。

## 启动博客前端

```bash
# 1) 后端保持运行（http://localhost:1337）
# 2) 给博客建一个「blog:* 只读」API 令牌，写入前端 .env
#    已自动生成：apps/frontend-blog/.env 里有 PUBLIC_STRAPI_URL / PUBLIC_STRAPI_BASE=/api/blog / API_TOKEN
pnpm --filter taboo-blog-frontend dev
# 打开 http://localhost:3000
```

页面：首页（文章网格）、/articles（分类/标签筛选）、/articles/{documentId}（详情，Blocks 渲染）、/search?q=关键词（$or + $containsi）、/about（页面类型）。

## 换前端怎么办

任何「用 Strapi 5 写的前端」都可以：

1. 在后台建一个空间（如 `other`），按前端需要的字段名建类型（可大写）。
2. 建一个该空间只读的 API 令牌，配到前端 `.env` 的 `PUBLIC_STRAPI_URL`（后端地址）、`PUBLIC_STRAPI_BASE`（`/api/{空间前缀}`）、`API_TOKEN`。
3. 前端代码里如果 URL 是 `${STRAPI_URL}/api/{endpoint}`，改成 `${STRAPI_URL}${PUBLIC_STRAPI_BASE}/{endpoint}`（本项目 `apps/frontend-blog` 已这样实现，可照抄）。
