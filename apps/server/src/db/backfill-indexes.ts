import { db } from './knex';
import { registry } from '../registry';
import { toJson } from '../lib/json';

const FLAG_KEY = 'sys:index_backfill_done';

/**
 * 为历史动态内容表一次性补建索引（document_id / published_at / deleted_at / 关系外键）。
 * 新建的表在 schema-builder 里已自带索引；此回填只跑一次，
 * 成功后在 settings 写入标记。个别索引已存在导致的失败逐条吞掉。
 */
export async function backfillContentIndexes(): Promise<void> {
  const k = db();
  const flag = await k('settings').where({ key: FLAG_KEY }).first();
  if (flag) return;

  for (const ct of registry.collections()) {
    if (!ct.tableName) continue;
    const indexesToTry: string[][] = [['document_id']];
    if (ct.options.publish !== false) indexesToTry.push(['published_at']);
    if (ct.options.softDelete !== false) indexesToTry.push(['deleted_at']);
    for (const f of ct.fields) {
      const rt = f.options?.relationType;
      if (f.type === 'relation' && (rt === 'manyToOne' || rt === 'oneToOne')) indexesToTry.push([f.name]);
    }
    await tryCreateIndexes(ct.tableName, indexesToTry);
  }

  // 标记完成（settings 不存在该表时直接跳过——系统尚未初始化）
  const hasSettings = await k.schema.hasTable('settings');
  if (hasSettings) {
    const exists = await k('settings').where({ key: FLAG_KEY }).first();
    if (!exists) await k('settings').insert({ key: FLAG_KEY, value: toJson({ done: true }), updated_at: new Date() });
  }
}

async function tryCreateIndexes(table: string, columns: string[][]): Promise<void> {
  const existing = new Set(Object.keys(await db()(table).columnInfo()));
  for (const cols of columns) {
    if (cols.some((c) => !existing.has(c))) continue;
    try {
      await db().schema.alterTable(table, (t) => {
        t.index(cols);
      });
    } catch {
      // 索引已存在 / 权限不足等情况：跳过该条，不影响其余
    }
  }
}
