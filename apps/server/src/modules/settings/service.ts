import { db } from '../../db/knex';
import { parseJson, toJson } from '../../lib/json';
import { notFound } from '../../lib/errors';

export async function getAllSettings() {
  const rows = await db()('settings').select('*');
  const out: Record<string, unknown> = {};
  for (const r of rows) out[r.key] = parseJson(r.value, null);
  return out;
}

export async function getSetting(key: string) {
  const row = await db()('settings').where({ key }).first();
  if (!row) throw notFound('设置项不存在');
  return { key, value: parseJson(row.value, null) };
}

export async function updateSetting(key: string, value: unknown) {
  const k = db();
  const exists = await k('settings').where({ key }).first();
  if (exists) {
    await k('settings').where({ key }).update({ value: toJson(value), updated_at: new Date() });
  } else {
    await k('settings').insert({ key, value: toJson(value), updated_at: new Date() });
  }
  return { key, value };
}

/** 更新当前登录用户资料（个人界面） */
export async function updateProfile(userId: number, input: { username?: string; email?: string | null; phone?: string | null; avatarMediaId?: number | null }) {
  const k = db();
  const user = await k('users').where({ id: userId }).first();
  if (!user) throw notFound('用户不存在');
  const patch: Record<string, unknown> = {};
  if (input.username !== undefined) patch.username = input.username;
  if (input.email !== undefined) patch.email = input.email || null;
  if (input.phone !== undefined) patch.phone = input.phone || null;
  if (input.avatarMediaId !== undefined) patch.avatar_media_id = input.avatarMediaId;
  await k('users').where({ id: userId }).update(patch);
  return k('users').where({ id: userId }).first();
}
