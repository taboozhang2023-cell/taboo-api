import { db } from './knex';
import { registry } from '../registry';
import { ulid } from '../lib/ulid';

/** 内容表内置列（documentId 始终存在；publishedAt / deletedAt 视类型开关） */
export const BUILTIN_COLUMNS = ['id', 'document_id', 'created_at', 'updated_at', 'published_at', 'deleted_at'] as const;

export function isBuiltinColumn(name: string): boolean {
  return (BUILTIN_COLUMNS as readonly string[]).includes(name);
}

/**
 * v2 迁移：
 * - 补齐 api_spaces / audit_logs 等系统表（已在 ensureSystemSchema 建）
 * - content_types 增加 space_id / options 列，并把无空间的类型归入默认空间
 * - media_files 增加 space_id 列并归入默认空间
 * - api_tokens 增加 request_count 列
 * - 所有内容表补齐内置列（document_id / published_at / deleted_at）并回填数据
 */
export async function ensureV2Migration(): Promise<void> {
  const k = db();

  // 1) 默认空间
  let defaultSpace = await k('api_spaces').where({ prefix: 'default' }).first();
  if (!defaultSpace) {
    const [id] = await k('api_spaces').insert({
      name: '默认空间',
      prefix: 'default',
      description: '系统默认空间（历史数据与示例）',
    });
    defaultSpace = { id };
  }

  // 2) content_types: 补列
  if (!(await k.schema.hasColumn('content_types', 'space_id'))) {
    await k.schema.alterTable('content_types', (t) => t.integer('space_id').nullable());
  }
  if (!(await k.schema.hasColumn('content_types', 'options'))) {
    await k.schema.alterTable('content_types', (t) => t.text('options').nullable());
  }
  // 无空间的类型归入默认空间
  const orphanTypes = await k('content_types').whereNull('space_id');
  for (const t of orphanTypes) {
    await k('content_types').where({ id: t.id }).update({ space_id: defaultSpace.id });
  }

  // 3) media_files: 补列并归入默认空间
  if (!(await k.schema.hasColumn('media_files', 'space_id'))) {
    await k.schema.alterTable('media_files', (t) => t.integer('space_id').nullable());
    await k('media_files').whereNull('space_id').update({ space_id: defaultSpace.id });
  }

  // 4) api_tokens: 补列
  if (!(await k.schema.hasColumn('api_tokens', 'request_count'))) {
    await k.schema.alterTable('api_tokens', (t) => t.integer('request_count').notNullable().defaultTo(0));
  }

  // 5) 内容表补齐内置列
  const types = await k('content_types').select('*');
  for (const ct of types) {
    if (!ct.table_name) continue;
    const table = ct.table_name;
    if (!(await k.schema.hasTable(table))) continue;
    const options = parseOptions(ct.options);

    if (!(await hasColumnNow(table, 'document_id'))) {
      await k.schema.alterTable(table, (t) => t.string('document_id').nullable());
    }
    if (options.publish && !(await hasColumnNow(table, 'published_at'))) {
      await k.schema.alterTable(table, (t) => t.timestamp('published_at').nullable());
    }
    if (options.softDelete && !(await hasColumnNow(table, 'deleted_at'))) {
      await k.schema.alterTable(table, (t) => t.timestamp('deleted_at').nullable());
    }

    // 回填 document_id
    const rows = await k(table).whereNull('document_id').select('id', 'created_at');
    for (const row of rows) {
      await k(table).where({ id: row.id }).update({ document_id: ulid() });
    }
    // 回填 published_at（按创建时间，避免历史数据全部“未发布”）
    if (options.publish) {
      const noPub = await k(table).whereNull('published_at').select('id', 'created_at');
      for (const row of noPub) {
        await k(table)
          .where({ id: row.id })
          .update({ published_at: row.created_at ?? new Date() });
      }
    }
  }

  await registry.load();
}

function parseOptions(value: string | null): { publish: boolean; softDelete: boolean } {
  try {
    const o = value ? JSON.parse(value) : {};
    return { publish: o.publish !== false, softDelete: o.softDelete !== false };
  } catch {
    return { publish: true, softDelete: true };
  }
}

async function hasColumnNow(table: string, column: string): Promise<boolean> {
  const info = await db()(table).columnInfo();
  return column in info;
}
