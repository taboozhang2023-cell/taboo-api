import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { db } from './knex';
import { insertAndGetId } from '../lib/db';
import { registry } from '../registry';
import { createContentType } from '../modules/content-types/service';
import { env, resolvePath } from '../config/env';
import { ulid } from '../lib/ulid';
import { joinTableName } from '../modules/schema-builder/service';

const DEMO_SQL = path.resolve(env.rootDir, '../frontend-blog/demo.sql');

function normTs(v: unknown): Date | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return new Date(v);
  const n = Number(v);
  if (!Number.isNaN(n)) return new Date(n);
  return new Date(String(v));
}

async function ensureType(spaceId: number, input: Parameters<typeof createContentType>[0]) {
  const uid = input.kind === 'component' ? `component::shared.${input.singularName}` : `${registry.spaceById(spaceId)!.prefix}:api::${input.singularName}.${input.singularName}`;
  if (registry.has(uid)) return registry.get(uid)!;
  const ct = await createContentType({ ...input, spaceId });
  return ct;
}

function loadDemo(): Record<string, any[]> {
  const sql = fs.readFileSync(DEMO_SQL, 'utf8');
  const d = new Database(':memory:');
  d.exec(sql);
  const out: Record<string, any[]> = {};
  for (const t of ['tags', 'pages', 'menus', 'categories', 'articles', 'articles_tags_lnk', 'articles_category_lnk']) {
    try {
      out[t] = d.prepare(`SELECT * FROM "${t}"`).all();
    } catch {
      out[t] = [];
    }
  }
  d.close();
  return out;
}

export async function seedBlog(): Promise<void> {
  if (!env.seedBlog) return;
  const k = db();

  let blogSpace = await k('api_spaces').where({ prefix: 'blog' }).first();
  if (!blogSpace) {
    const id = await insertAndGetId('api_spaces', { name: '博客', prefix: 'blog', description: 'frontend-blog（Astro）对接空间' });
    blogSpace = { id };
  }
  await registry.load();
  const spaceId = blogSpace.id;

  // 类型（字段名对齐 frontend-blog）
  await ensureType(spaceId, {
    name: '分类',
    kind: 'collectionType',
    singularName: 'category',
    pluralName: 'categories',
    fields: [
      { name: 'Name', label: '名称', type: 'text', options: { required: true, unique: true } },
      { name: 'CoverImage', label: '封面图', type: 'media', options: { mediaMultiple: false } },
    ],
  });
  await ensureType(spaceId, {
    name: '标签',
    kind: 'collectionType',
    singularName: 'tag',
    pluralName: 'tags',
    fields: [{ name: 'Name', label: '名称', type: 'text', options: { required: true, unique: true } }],
  });
  await ensureType(spaceId, {
    name: '菜单',
    kind: 'collectionType',
    singularName: 'menu',
    pluralName: 'menus',
    fields: [
      { name: 'name', label: '名称', type: 'text' },
      { name: 'href', label: '链接', type: 'text' },
      { name: 'icon', label: '图标', type: 'text' },
      { name: 'sort', label: '排序', type: 'number', options: { numberFormat: 'integer', default: 0 } },
    ],
  });
  await ensureType(spaceId, {
    name: '页面',
    kind: 'collectionType',
    singularName: 'page',
    pluralName: 'pages',
    fields: [
      { name: 'Title', label: '标题', type: 'text', options: { required: true } },
      { name: 'Slug', label: '别名', type: 'text', options: { required: true, unique: true } },
      { name: 'Content', label: '内容', type: 'blocks' },
    ],
  });
  await ensureType(spaceId, {
    name: '文章',
    kind: 'collectionType',
    singularName: 'article',
    pluralName: 'articles',
    fields: [
      { name: 'Title', label: '标题', type: 'text', options: { required: true, unique: true } },
      { name: 'Excerpt', label: '摘要', type: 'textarea' },
      { name: 'Content', label: '正文', type: 'blocks' },
      { name: 'category', label: '分类', type: 'relation', options: { relationType: 'manyToOne', target: `blog:api::category.category`, inversedBy: 'articles' } },
      { name: 'tags', label: '标签', type: 'relation', options: { relationType: 'manyToMany', target: `blog:api::tag.tag`, inversedBy: 'articles' } },
    ],
  });
  await ensureType(spaceId, {
    name: '全局设置',
    kind: 'singleType',
    singularName: 'global-setting',
    fields: [
      { name: 'SiteName', label: '站点名称', type: 'text' },
      { name: 'SiteDescription', label: '站点描述', type: 'textarea' },
      { name: 'AuthorName', label: '作者名', type: 'text' },
      { name: 'AuthorAvatar', label: '作者头像', type: 'media', options: { mediaMultiple: false } },
    ],
  });

  await registry.load();

  // demo.sql 导入（仅当 blog 空间文章为空）
  const articlesCt = registry.get(`blog:api::article.article`)!;
  const articlesCount = Number((await k(articlesCt.tableName!).count<{ c: number }>('* as c').first())?.c || 0);
  if (articlesCount > 0 || !fs.existsSync(DEMO_SQL)) return;

  const demo = loadDemo();

  // 分类：取已发布行（按 document_id 去重）
  const catMap = new Map<number, number>(); // old id -> new id
  const publishedCats = demo.categories.filter((r) => r.published_at != null);
  const seenCats = new Set<string>();
  for (const r of publishedCats) {
    if (seenCats.has(r.document_id)) continue;
    seenCats.add(r.document_id);
    const id = await insertAndGetId('content_' + 'blog_api_category_category', {
      document_id: r.document_id || ulid(),
      Name: r.name ?? '未命名',
      created_at: normTs(r.created_at),
      updated_at: normTs(r.updated_at),
      published_at: normTs(r.published_at),
    });
    catMap.set(r.id, id);
  }

  // 标签
  const tagMap = new Map<number, number>();
  const seenTags = new Set<string>();
  for (const r of demo.tags.filter((x) => x.published_at != null)) {
    if (seenTags.has(r.document_id)) continue;
    seenTags.add(r.document_id);
    const id = await insertAndGetId('content_' + 'blog_api_tag_tag', {
      document_id: r.document_id || ulid(),
      Name: r.name ?? '未命名',
      created_at: normTs(r.created_at),
      updated_at: normTs(r.updated_at),
      published_at: normTs(r.published_at),
    });
    tagMap.set(r.id, id);
  }

  // 菜单
  for (const r of demo.menus.filter((x) => x.published_at != null)) {
    await insertAndGetId('content_' + 'blog_api_menu_menu', {
      document_id: r.document_id || ulid(),
      name: r.name ?? '',
      href: r.href ?? '/',
      icon: r.icon ?? '',
      sort: r.sort ?? 0,
      created_at: normTs(r.created_at),
      updated_at: normTs(r.updated_at),
      published_at: normTs(r.published_at),
    });
  }

  // 页面
  for (const r of demo.pages.filter((x) => x.published_at != null)) {
    await insertAndGetId('content_' + 'blog_api_page_page', {
      document_id: r.document_id || ulid(),
      Title: r.title ?? '',
      Slug: r.slug ?? '',
      Content: r.content ?? '[]',
      created_at: normTs(r.created_at),
      updated_at: normTs(r.updated_at),
      published_at: normTs(r.published_at),
    });
  }

  // 文章
  const articleMap = new Map<number, number>();
  const seenArticles = new Set<string>();
  for (const r of demo.articles.filter((x) => x.published_at != null)) {
    if (seenArticles.has(r.document_id)) continue;
    seenArticles.add(r.document_id);
    const id = await insertAndGetId(articlesCt.tableName!, {
      document_id: r.document_id || ulid(),
      Title: r.title ?? '未命名',
      Excerpt: r.excerpt ?? null,
      Content: r.content ?? '[]',
      created_at: normTs(r.created_at),
      updated_at: normTs(r.updated_at),
      published_at: normTs(r.published_at),
    });
    articleMap.set(r.id, id);
  }

  // 关系：文章-标签（m2m）
  const tagsLink = joinTableName(articlesCt.tableName!, 'tags');
  let ord = 0;
  for (const link of demo.articles_tags_lnk) {
    const a = articleMap.get(link.article_id);
    const b = tagMap.get(link.tag_id);
    if (a == null || b == null) continue;
    await k(tagsLink).insert({ a_id: a, b_id: b, sort_order: ord++ });
  }

  // 关系：文章-分类（manyToOne，写入 category 列）
  for (const link of demo.articles_category_lnk) {
    const a = articleMap.get(link.article_id);
    const c = catMap.get(link.category_id);
    if (a == null || c == null) continue;
    await k(articlesCt.tableName!).where({ id: a }).update({ category: c });
  }

  // 全局设置示例
  const globalCt = registry.get(`blog:api::global-setting.global-setting`);
  const gTable = globalCt?.tableName;
  if (gTable) {
    const has = await k(gTable).first();
    if (!has) {
      await insertAndGetId(gTable, {
        document_id: ulid(),
        SiteName: 'taboo-blog',
        SiteDescription: '全栈开发 / 记录技术与生活',
        AuthorName: 'Taboo',
        created_at: new Date(),
        updated_at: new Date(),
        published_at: new Date(),
      });
    }
  }

  await registry.load();
}
