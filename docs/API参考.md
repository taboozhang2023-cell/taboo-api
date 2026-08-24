# API 参考（内容接口速查）

所有内容接口前缀：`/api/{空间前缀}/{类型复数名}`（单一类型用单数名）。鉴权：`Authorization: Bearer <API 令牌或管理员 JWT>`。

## 记录内置字段

| 字段 | 说明 |
|---|---|
| `id` | 数字主键（内部） |
| `documentId` | 26 位 ULID，对外唯一标识（对齐 Strapi 5） |
| `createdAt` / `updatedAt` | ISO 时间 |
| `publishedAt` | 发布标记：null=草稿；API 默认只返回非 null |
| `deletedAt` | 软删除标记；默认隐藏；`?withDeleted=true`（管理员）可见 |

## 查询参数

```
GET /api/blog/articles
  ?sort=publishedAt:desc,title:asc
  &pagination[page]=1&pagination[pageSize]=25
  &populate=category,tags          # 或 populate=*
  &filters[title][$containsi]=词    # 忽略大小写包含
  &filters[$or][0][Title][$containsi]=a&filters[$or][1][Excerpt][$containsi]=b
  &filters[category][documentId][$eq]=xxx   # 按关系目标筛选
  &filters[views][$gte]=10
  &withDeleted=true                # 仅管理员：含软删记录
```

操作符：`$eq $ne $eqi $nei $contains $notContains $containsi $notContainsi $startsWith $endsWith $startsWithi $endsWithi $gt $gte $lt $lte $in $nin $null $notNull`，支持 `$or` / `$and` 组合，支持关系嵌套（`filters[关系字段][目标字段][操作]`）。

## 增删改

```
POST   /api/blog/articles                # 创建（保存即发布：publishedAt=now）
GET    /api/blog/articles/{documentId}   # 详情
PUT    /api/blog/articles/{documentId}   # 更新
DELETE /api/blog/articles/{documentId}   # 软删除（?force=true 彻底删除）
POST   /api/blog/articles/{documentId}/publish      # 发布（管理员）
POST   /api/blog/articles/{documentId}/unpublish    # 取消发布（管理员）
POST   /api/blog/articles/{documentId}/restore      # 恢复软删（管理员）
```

## 媒体

```
GET  /api/admin/media?spacePrefix=blog            # 列文件
POST /api/admin/media/upload?spacePrefix=blog     # 上传（multipart, file 字段）
POST /api/admin/media/batch-move?spacePrefix=blog # 批量移动 {ids, folderId}
```

## 权限 subject 约定

- 类型：`{空间前缀}:{类型uid}`（如 `blog:api::article.article`）
- 空间通配：`{空间前缀}:*`（含该空间媒体）
- 媒体：`{空间前缀}:media`
- 系统：`settings / users / roles / api-tokens / content-types`

## 错误格式

```json
{ "error": { "code": "BAD_REQUEST|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|CONFLICT", "message": "中文提示", "details": {...} } }
```

## 文档页

- `/docs?space=blog`：Scalar 文档（跟随当前空间）
- `/openapi/blog.json`：该空间的 OpenAPI 3.1
