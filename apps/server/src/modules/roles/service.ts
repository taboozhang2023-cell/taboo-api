import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { registry } from '../../registry';
import { parseJson, toJson } from '../../lib/json';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { SYSTEM_SUBJECTS, type Permission } from '../../lib/permissions';

function serialize(r: Record<string, unknown>) {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    description: r.description,
    isDefault: !!r.is_default,
    permissions: parseJson(r.permissions, null),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function listRoles() {
  return db()('roles').select('*').orderBy('id', 'asc').then((rows) => rows.map(serialize));
}

export async function createRole(input: { name: string; code: string; description?: string; permissions: Permission[] | null }) {
  const k = db();
  if (!input.name || !input.code) throw badRequest('角色名称和编码必填');
  const dup = await k('roles').where({ code: input.code }).first();
  if (dup) throw conflict('该角色编码已存在');
  const id = await insertAndGetId('roles', {
    name: input.name,
    code: input.code,
    description: input.description || null,
    is_default: false,
    permissions: input.permissions === null ? null : toJson(input.permissions || []),
  });
  return serialize(await k('roles').where({ id }).first());
}

export async function updateRole(
  id: number,
  input: { name?: string; description?: string; permissions?: Permission[] | null },
) {
  const k = db();
  const role = await k('roles').where({ id }).first();
  if (!role) throw notFound('角色不存在');
  if (role.code === 'super-admin') throw badRequest('超级管理员角色不可修改');

  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.description !== undefined) patch.description = input.description;
  if (input.permissions !== undefined) patch.permissions = toJson(input.permissions || []);
  await k('roles').where({ id }).update(patch);
  return serialize(await k('roles').where({ id }).first());
}

export async function deleteRole(id: number) {
  const role = await db()('roles').where({ id }).first();
  if (!role) throw notFound('角色不存在');
  if (role.code === 'super-admin') throw badRequest('超级管理员角色不可删除');
  const users = await db()('users').where({ role_id: id }).first();
  if (users) throw badRequest('该角色下仍有用户，请先调整用户角色');
  await db()('roles').where({ id }).del();
}

/** 权限矩阵的 subject 列表：系统模块 + 按空间分组的类型与媒体 */
export function permissionSubjects() {
  const out = [...SYSTEM_SUBJECTS];
  for (const space of registry.spacesList()) {
    out.push({ key: `${space.prefix}:*`, label: `【${space.name}】全部内容与媒体` });
    const types = registry.typesInSpace(space.id);
    for (const t of types) {
      const kindLabel = t.kind === 'singleType' ? '单一类型' : t.kind === 'component' ? '组件' : '集合类型';
      out.push({ key: t.subject, label: `${space.name} / ${t.name}（${kindLabel}）` });
    }
    out.push({ key: `${space.prefix}:media`, label: `${space.name} / 媒体库` });
  }
  return out;
}
