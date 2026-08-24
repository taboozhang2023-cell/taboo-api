import type { FieldDef } from '@taboo/shared';
import type { Knex } from 'knex';
import { db } from '../../db/knex';

/** 由 uid 生成物理表名 */
export function tableNameFor(uid: string): string {
  return (
    'content_' +
    uid
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .toLowerCase()
  );
}

export function joinTableName(sourceTable: string, fieldName: string): string {
  return `${sourceTable}__${fieldName}`;
}

export interface TypeBuiltins {
  publish: boolean;
  softDelete: boolean;
}

/** 内容表内置列（documentId 始终；publishedAt/deletedAt 按开关） */
export function builtInColumnNames(b: TypeBuiltins): string[] {
  const cols = ['id', 'document_id', 'created_at', 'updated_at'];
  if (b.publish) cols.push('published_at');
  if (b.softDelete) cols.push('deleted_at');
  return cols;
}

export function isOwningRelation(field: FieldDef): boolean {
  const rt = field.options?.relationType;
  return rt === 'manyToOne' || rt === 'oneToOne';
}

export function columnFields(fields: FieldDef[]): FieldDef[] {
  return fields.filter((f) => {
    if (f.type === 'relation') return isOwningRelation(f);
    return true;
  });
}

export function manyToManyFields(fields: FieldDef[]): FieldDef[] {
  return fields.filter((f) => f.type === 'relation' && f.options?.relationType === 'manyToMany');
}

function addColumn(t: Knex.CreateTableBuilder | Knex.AlterTableBuilder, f: FieldDef): void {
  const o = f.options || {};
  switch (f.type) {
    case 'number':
      if (o.numberFormat === 'bigint') t.bigInteger(f.name).nullable();
      else if (o.numberFormat === 'decimal' || o.numberFormat === 'float') t.decimal(f.name, 14, 6).nullable();
      else t.integer(f.name).nullable();
      break;
    case 'boolean':
      t.boolean(f.name).nullable();
      break;
    case 'date':
      if (o.dateType === 'date') t.date(f.name).nullable();
      else if (o.dateType === 'time') t.time(f.name).nullable();
      else t.datetime(f.name).nullable();
      break;
    case 'textarea':
    case 'richtext':
    case 'blocks':
    case 'media':
    case 'json':
    case 'component':
      t.text(f.name).nullable();
      break;
    case 'relation':
      t.integer(f.name).nullable();
      break;
    default:
      // text / email / uid / enum / password
      t.string(f.name, o.maxLength || 255).nullable();
      break;
  }
}

async function createTable(tableName: string, cols: FieldDef[], builtins: TypeBuiltins): Promise<void> {
  const k = db();
  await k.schema.createTable(tableName, (t) => {
    t.increments('id').primary();
    // 热路径索引：documentId 查找、发布过滤、回收站过滤
    t.string('document_id').nullable().index();
    if (builtins.publish) t.timestamp('published_at').nullable().index();
    if (builtins.softDelete) t.timestamp('deleted_at').nullable().index();
    for (const c of cols) {
      addColumn(t, c);
      // 拥有方关系列即外键，建索引加速关联查询
      if (c.type === 'relation') t.index([c.name]);
    }
    t.timestamps(true, true);
  });
}

async function rebuildTable(tableName: string, cols: FieldDef[], builtins: TypeBuiltins): Promise<void> {
  const k = db();
  const tmp = `${tableName}__tmp_${Date.now()}`;
  const rows = await k(tableName).select('*');
  await createTable(tmp, cols, builtins);

  const copyCols = [...builtInColumnNames(builtins), ...cols.map((c) => c.name)];
  for (const row of rows) {
    const data: Record<string, unknown> = {};
    for (const name of copyCols) {
      if (name in row) data[name] = row[name];
    }
    if (Object.keys(data).length) await k(tmp).insert(data);
  }

  await k.schema.dropTable(tableName);
  await k.schema.renameTable(tmp, tableName);
}

export interface SyncOptions {
  forceRebuild?: boolean;
}

/**
 * 让物理表与字段定义保持一致（含内置列）。
 * - 表不存在 -> 建表
 * - 仅新增列 -> alter 加列
 * - 删除列 / 强制重建 -> 重建表
 */
export async function syncTypeTable(
  ct: { tableName: string; fields: FieldDef[]; options?: TypeBuiltins },
  opts: SyncOptions = {},
): Promise<void> {
  const k = db();
  const { tableName } = ct;
  const builtins: TypeBuiltins = { publish: true, softDelete: true, ...(ct.options || {}) };
  const cols = columnFields(ct.fields);

  const exists = await k.schema.hasTable(tableName);
  if (!exists) {
    await createTable(tableName, cols, builtins);
    return;
  }

  if (opts.forceRebuild) {
    await rebuildTable(tableName, cols, builtins);
    return;
  }

  const info = await k(tableName).columnInfo();
  const existing = Object.keys(info);
  const desired = [...builtInColumnNames(builtins), ...cols.map((c) => c.name)];
  const removed = existing.filter((c) => !desired.includes(c));
  const added = desired.filter((c) => !existing.includes(c));

  if (removed.length > 0) {
    await rebuildTable(tableName, cols, builtins);
    return;
  }

  if (added.length > 0) {
    await k.schema.alterTable(tableName, (t) => {
      for (const name of added) {
        if (name === 'id') continue;
        if (name === 'document_id') {
          t.string('document_id').nullable();
          continue;
        }
        if (name === 'published_at') {
          t.timestamp('published_at').nullable();
          continue;
        }
        if (name === 'deleted_at') {
          t.timestamp('deleted_at').nullable();
          continue;
        }
        if (name === 'created_at' || name === 'updated_at') continue;
        const f = cols.find((c) => c.name === name);
        if (f) addColumn(t, f);
      }
    });
  }
}

export async function ensureJoinTables(sourceTable: string, fields: FieldDef[]): Promise<void> {
  for (const f of manyToManyFields(fields)) {
    await ensureJoinTable(sourceTable, f.name);
  }
}

export async function ensureJoinTable(sourceTable: string, fieldName: string): Promise<void> {
  const k = db();
  const jt = joinTableName(sourceTable, fieldName);
  if (await k.schema.hasTable(jt)) return;
  await k.schema.createTable(jt, (t) => {
    t.integer('a_id').notNullable();
    t.integer('b_id').notNullable();
    t.integer('sort_order').notNullable().defaultTo(0);
    t.primary(['a_id', 'b_id']);
  });
}

export async function dropJoinTable(sourceTable: string, fieldName: string): Promise<void> {
  const k = db();
  const jt = joinTableName(sourceTable, fieldName);
  if (await k.schema.hasTable(jt)) await k.schema.dropTable(jt);
}

export async function dropTable(tableName: string): Promise<void> {
  const k = db();
  if (await k.schema.hasTable(tableName)) await k.schema.dropTable(tableName);
}
