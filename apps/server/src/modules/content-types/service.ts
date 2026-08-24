import { z } from 'zod';
import type { FieldDef } from '@taboo/shared';
import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { registry, type LoadedContentType } from '../../registry';
import { toJson } from '../../lib/json';
import { badRequest, conflict, notFound } from '../../lib/errors';
import * as sb from '../schema-builder/service';

const fieldTypes = [
  'text', 'textarea', 'richtext', 'blocks', 'number', 'boolean', 'date', 'email',
  'password', 'uid', 'enum', 'media', 'relation', 'json', 'component',
] as const;

const fieldSchema = z.object({
  name: z
    .string()
    .regex(/^[A-Za-z][A-Za-z0-9]*$/, '字段名须以字母开头，仅含字母数字（可与 Strapi 一致使用大写）'),
  label: z.string().min(1, '字段显示名必填'),
  type: z.enum(fieldTypes),
  options: z.record(z.any()).optional(),
});

export const typeSchema = z.object({
  name: z.string().min(1, '显示名必填'),
  kind: z.enum(['collectionType', 'singleType', 'component']),
  singularName: z
    .string()
    .regex(/^[a-z][a-z0-9-]*$/, '单数名需为小写英文（用于唯一标识）'),
  pluralName: z
    .string()
    .regex(/^[a-z][a-z0-9-]*$/, '复数名需为小写英文（用于路由）')
    .optional(),
  description: z.string().optional(),
  spaceId: z.number().int().positive().optional(),
  options: z
    .object({
      publish: z.boolean().optional(),
      softDelete: z.boolean().optional(),
    })
    .optional(),
  fields: z.array(fieldSchema).default([]),
});

export type TypeInput = z.infer<typeof typeSchema>;

function uidFor(input: TypeInput, spacePrefix: string | null): string {
  if (input.kind === 'component') return `component::shared.${input.singularName}`;
  const base = `api::${input.singularName}.${input.singularName}`;
  return spacePrefix ? `${spacePrefix}:${base}` : base;
}

function fieldSignature(f: FieldDef): string {
  const o = f.options || {};
  if (f.type === 'number') return `number:${o.numberFormat || 'integer'}`;
  if (f.type === 'date') return `date:${o.dateType || 'datetime'}`;
  if (f.type === 'relation') return `relation:${o.relationType || ''}`;
  return f.type;
}

async function insertFields(ctId: number, fields: FieldDef[]): Promise<void> {
  const k = db();
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    await k('fields').insert({
      content_type_id: ctId,
      name: f.name,
      label: f.label,
      type: f.type,
      options: toJson(f.options || {}),
      order: i,
    });
  }
}

function resolveSpace(spaceId: number | undefined): { id: number; prefix: string } {
  if (spaceId) {
    const space = registry.spaceById(spaceId);
    if (space) return { id: space.id, prefix: space.prefix };
  }
  const def = registry.spaceByPrefix('default');
  if (!def) throw badRequest('默认空间不存在');
  return { id: def.id, prefix: def.prefix };
}

export function listContentTypes(kind?: string, spaceId?: number): LoadedContentType[] {
  let all = registry.all();
  if (kind) all = all.filter((t) => t.kind === kind);
  if (spaceId !== undefined) all = all.filter((t) => t.spaceId === spaceId);
  return all;
}

export function getContentType(uid: string): LoadedContentType {
  const t = registry.get(uid);
  if (!t) throw notFound('内容类型不存在');
  return t;
}

export async function createContentType(input: TypeInput): Promise<LoadedContentType> {
  const data = typeSchema.parse(input);
  const space = resolveSpace(data.spaceId);
  if (data.kind !== 'component' && registry.hasSingularInSpace(data.singularName, space.id)) {
    throw conflict('该空间已存在同名单数名的类型');
  }
  const uid = uidFor(data, data.kind === 'component' ? null : space.prefix);
  if (registry.has(uid)) throw conflict('该唯一标识已存在');
  const k = db();

  const pluralName =
    data.kind === 'collectionType' ? data.pluralName || data.singularName : data.singularName;
  const tableName = data.kind === 'component' ? null : sb.tableNameFor(uid);
  const options = { publish: data.options?.publish !== false, softDelete: data.options?.softDelete !== false };

  const ctId = await insertAndGetId('content_types', {
    uid,
    kind: data.kind,
    name: data.name,
    singular_name: data.singularName,
    plural_name: pluralName,
    description: data.description ?? null,
    table_name: tableName,
    space_id: data.kind === 'component' ? null : space.id,
    options: toJson(options),
    view_config: toJson({}),
  });

  await insertFields(ctId, data.fields);

  if (tableName) {
    await sb.syncTypeTable({ tableName, fields: data.fields, options });
    await sb.ensureJoinTables(tableName, data.fields);
  }

  await registry.load();
  return getContentType(uid);
}

export async function updateContentType(uid: string, input: TypeInput): Promise<LoadedContentType> {
  const data = typeSchema.parse(input);
  const existing = registry.get(uid);
  if (!existing) throw notFound('内容类型不存在');
  const k = db();

  const pluralName =
    data.kind === 'collectionType' ? data.pluralName || data.singularName : data.singularName;
  const options = { publish: data.options?.publish !== false, softDelete: data.options?.softDelete !== false };

  await k('content_types').where({ id: existing.id }).update({
    name: data.name,
    plural_name: pluralName,
    description: data.description ?? null,
    options: toJson(options),
  });

  const oldMap = new Map(existing.fields.map((f) => [f.name, f]));
  const newMap = new Map(data.fields.map((f) => [f.name, f]));
  const removed = existing.fields.filter((f) => !newMap.has(f.name));
  const typeChanged = data.fields.filter((f) => {
    const old = oldMap.get(f.name);
    return old && fieldSignature(old) !== fieldSignature(f);
  });

  for (const f of removed) {
    await k('fields').where({ id: f.id }).del();
    if (existing.tableName && f.type === 'relation' && f.options?.relationType === 'manyToMany') {
      await sb.dropJoinTable(existing.tableName, f.name);
    }
  }

  for (let i = 0; i < data.fields.length; i++) {
    const f = data.fields[i];
    const old = oldMap.get(f.name);
    if (old) {
      await k('fields').where({ id: old.id }).update({
        label: f.label,
        type: f.type,
        options: toJson(f.options || {}),
        order: i,
      });
    } else {
      await k('fields').insert({
        content_type_id: existing.id,
        name: f.name,
        label: f.label,
        type: f.type,
        options: toJson(f.options || {}),
        order: i,
      });
    }
  }

  if (existing.tableName) {
    await sb.syncTypeTable(
      { tableName: existing.tableName, fields: data.fields, options },
      { forceRebuild: typeChanged.length > 0 },
    );
    await sb.ensureJoinTables(existing.tableName, data.fields);
  }

  await registry.load();
  return getContentType(uid);
}

export async function removeContentType(uid: string): Promise<void> {
  const existing = registry.get(uid);
  if (!existing) throw notFound('内容类型不存在');
  const k = db();

  if (existing.tableName) {
    for (const f of existing.fields) {
      if (f.type === 'relation' && f.options?.relationType === 'manyToMany') {
        await sb.dropJoinTable(existing.tableName, f.name);
      }
    }
    for (const other of registry.all()) {
      if (other.id === existing.id || !other.tableName) continue;
      for (const f of other.fields) {
        if (f.type === 'relation' && f.options?.relationType === 'manyToMany' && f.options?.target === uid) {
          await sb.dropJoinTable(other.tableName, f.name);
        }
      }
    }
    await sb.dropTable(existing.tableName);
  }

  await k('fields').where({ content_type_id: existing.id }).del();
  await k('content_types').where({ id: existing.id }).del();
  await registry.load();
}

/** 克隆类型到（另一个）空间：复制类型 + 全部字段，重新建表 */
export async function cloneContentType(
  sourceUid: string,
  input: { spaceId: number; name: string; singularName: string; pluralName?: string },
): Promise<LoadedContentType> {
  const source = registry.get(sourceUid);
  if (!source) throw notFound('源类型不存在');
  const space = registry.spaceById(input.spaceId);
  if (!space) throw badRequest('目标空间不存在');
  if (registry.hasSingularInSpace(input.singularName, space.id)) {
    throw conflict('目标空间已存在同名单数名的类型');
  }

  const uid = `${space.prefix}:api::${input.singularName}.${input.singularName}`;
  const pluralName = input.pluralName || input.singularName;
  const tableName = sb.tableNameFor(uid);

  const k = db();
  const ctId = await insertAndGetId('content_types', {
    uid,
    kind: source.kind,
    name: input.name,
    singular_name: input.singularName,
    plural_name: pluralName,
    description: source.description ?? null,
    table_name: tableName,
    space_id: space.id,
    options: toJson(source.options),
    view_config: toJson(source.viewConfig || {}),
  });
  await insertFields(ctId, source.fields);
  await sb.syncTypeTable({ tableName, fields: source.fields, options: source.options });
  await sb.ensureJoinTables(tableName, source.fields);
  await registry.load();
  return getContentType(uid);
}
