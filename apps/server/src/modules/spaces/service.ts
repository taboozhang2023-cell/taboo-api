import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { registry } from '../../registry';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { ulid } from '../../lib/ulid';
import { createContentType } from '../content-types/service';
import type { Permission } from '../../lib/permissions';

function serialize(s: Record<string, unknown>) {
  return {
    id: s.id,
    name: s.name,
    prefix: s.prefix,
    description: s.description,
    createdAt: s.created_at,
    updatedAt: s.updated_at,
  };
}

export function listSpaces() {
  return registry.spacesList();
}

/**
 * 当前用户「可访问」的空间：对某空间下任一 subject（{prefix}:* / {prefix}:media /
 * 具体类型 uid）拥有任意权限。用于空间切换器；超级管理员（permissions=null）返回全部。
 */
export function accessibleSpaces(permissions: unknown[] | null | undefined) {
  const all = registry.spacesList();
  if (permissions === null) return all;
  if (!Array.isArray(permissions)) return [];
  return all.filter((s) =>
    (permissions as Permission[]).some((p) => {
      const subject = typeof p?.subject === 'string' ? p.subject : '';
      return subject.startsWith(`${s.prefix}:`);
    }),
  );
}

export async function createSpace(input: { name: string; prefix: string; description?: string; withExample?: boolean }) {
  if (!input.name) throw badRequest('空间名称必填');
  if (!input.prefix || !/^[a-z][a-z0-9-]*$/.test(input.prefix)) {
    throw badRequest('前缀必须为小写英文/数字/中划线，且不能以数字开头');
  }
  if (registry.spaceByPrefix(input.prefix)) throw conflict('该前缀已存在');
  const id = await insertAndGetId('api_spaces', {
    name: input.name,
    prefix: input.prefix,
    description: input.description ?? null,
  });
  await registry.load();
  if (input.withExample) await scaffoldBasicExample(id);
  return registry.spaceById(id);
}

/**
 * 生成最基础的示例：一个「文章」类型（标题 + Blocks 内容）和两条示例内容，
 * 用于让用户快速看到一个空间从建类型到出内容、再到 API 可调用的完整效果。
 */
export async function scaffoldBasicExample(spaceId: number) {
  const space = registry.spaceById(spaceId);
  if (!space) throw notFound('空间不存在');
  const existing = registry.typesInSpace(spaceId);
  if (existing.length > 0) throw badRequest('该空间已有内容类型，不再生成示例');

  const ct = await createContentType({
    name: '文章',
    kind: 'collectionType',
    singularName: 'article',
    pluralName: 'articles',
    spaceId,
    fields: [
      { name: 'title', label: '标题', type: 'text', options: { required: true, unique: true } },
      { name: 'content', label: '内容', type: 'blocks' },
    ],
  });

  const k = db();
  const now = new Date();
  const sample = [
    {
      title: '你好，世界',
      content: [{ type: 'paragraph', children: [{ type: 'text', text: '这是第一条示例文章。你可以到「内容管理器」编辑它，或用 API 令牌读取。' }] }],
    },
    {
      title: '如何调用 API',
      content: [{ type: 'paragraph', children: [{ type: 'text', text: `用 API 令牌访问 GET /api/${space.prefix}/articles?populate=* 即可读到这些内容。` }] }],
    },
  ];
  for (const s of sample) {
    await k(ct.tableName!).insert({
      document_id: ulid(),
      title: s.title,
      content: JSON.stringify(s.content),
      created_at: now,
      updated_at: now,
      published_at: now,
    });
  }

  await registry.load();
  return registry.get(ct.uid);
}

export async function updateSpace(id: number, input: { name?: string; description?: string }) {
  const space = registry.spaceById(id);
  if (!space) throw notFound('空间不存在');
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.description !== undefined) patch.description = input.description;
  await db()('api_spaces').where({ id }).update(patch);
  await registry.load();
  return registry.spaceById(id);
}

export async function deleteSpace(id: number) {
  const space = registry.spaceById(id);
  if (!space) throw notFound('空间不存在');
  if (space.prefix === 'default') throw badRequest('默认空间不可删除');
  const types = registry.typesInSpace(id);
  if (types.length > 0) throw badRequest('该空间下仍有内容类型，请先移动或删除');
  const media = await db()('media_files').where({ space_id: id }).first();
  if (media) throw badRequest('该空间下仍有媒体文件，请先移走或删除');
  await db()('api_spaces').where({ id }).del();
  await registry.load();
}
