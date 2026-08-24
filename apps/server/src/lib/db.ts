import { env } from '../config/env';
import { db } from '../db/knex';

/**
 * 插入一条记录并返回自增主键 ID。
 * PostgreSQL 走 RETURNING id；MySQL/SQLite 的 insert() 直接返回 [id]。
 */
export async function insertAndGetId(table: string, data: Record<string, unknown>): Promise<number> {
  const k = db();
  if (env.dbClient === 'postgres') {
    const rows = await k(table).insert(data).returning('id');
    return Number((rows[0] as { id?: unknown } | undefined)?.id);
  }
  const [id] = (await k(table).insert(data)) as unknown as [number];
  return Number(id);
}
