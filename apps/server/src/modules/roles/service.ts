import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { registry } from '../../registry';
import { parseJson, toJson } from '../../lib/json';
import { badRequest, conflict, forbidden, notFound } from '../../lib/errors';
import { SYSTEM_SUBJECTS, permissionsSchema, type Permission } from '../../lib/permissions';
import { writeAudit } from '../../lib/audit';
import { invalidateRole } from '../../lib/permission-cache';

/** 操作者上下文：权限内容的写入仅限超级管理员 */
export interface Actor {
  userId?: number;
  roleCode: string;
  username?: string | null;
}

function assertActorSuper(actor: Actor) {
  if (actor.roleCode !== 'super-admin') throw forbidden('仅超级管理员可设置角色权限');
}

/** 校验并规范化 permissions：不允许 null（全权限仅超级管理员角色），数组逐条 zod 校验 */
export function normalizePermissions(input: Permission[] | null | undefined): Permission[] {
  if (input === null) throw badRequest('permissions 不能为 null，全部权限仅限内置超级管理员角色');
  return permissionsSchema.parse(input ?? []);
}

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

export async function createRole(
  input: { name: string; code: string; description?: string; permissions?: Permission[] | null },
  actor: Actor,
) {
  const k = db();
  if (!input.name || !input.code) throw badRequest('角色名称和编码必填');
  // 有任何权限内容（或显式传 null）都必须是超级管理员操作；普通管理者只能建空角色
  if (input.permissions !== undefined) assertActorSuper(actor);
  const permissions = input.permissions === undefined ? [] : normalizePermissions(input.permissions);
  const dup = await k('roles').where({ code: input.code }).first();
  if (dup) throw conflict('该角色编码已存在');
  const id = await insertAndGetId('roles', {
    name: input.name,
    code: input.code,
    description: input.description || null,
    is_default: false,
    permissions: toJson(permissions),
  });
  await writeAudit(actor, 'role-create', 'roles', id, { name: input.name, code: input.code, permissionCount: permissions.length });
  return serialize(await k('roles').where({ id }).first());
}

export async function updateRole(
  id: number,
  input: { name?: string; description?: string; permissions?: Permission[] | null },
  actor: Actor,
) {
  const k = db();
  const role = await k('roles').where({ id }).first();
  if (!role) throw notFound('角色不存在');
  if (role.code === 'super-admin') throw badRequest('超级管理员角色不可修改');

  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.description !== undefined) patch.description = input.description;
  if (input.permissions !== undefined) {
    // 权限内容仅限超级管理员写入：普通「角色编辑者」无法自我加权，
    // 超级管理员自身角色又不可修改，提权路径即被完全封死。
    assertActorSuper(actor);
    patch.permissions = toJson(normalizePermissions(input.permissions));
  }
  await k('roles').where({ id }).update(patch);
  invalidateRole(id);
  // 审计：记录权限变更前后对比（谁在什么时候把什么角色的权限改成了什么）
  const oldPerms = parseJson<Permission[]>(role.permissions, []);
  await writeAudit(actor, 'role-update', 'roles', id, {
    code: role.code,
    name: input.name ?? role.name,
    changedFields: Object.keys(patch),
    permissionsBefore: Array.isArray(oldPerms) ? oldPerms : null,
    permissionsAfter: input.permissions !== undefined ? normalizePermissions(input.permissions) : undefined,
  });
  return serialize(await k('roles').where({ id }).first());
}

export async function deleteRole(id: number, actor?: Actor) {
  const role = await db()('roles').where({ id }).first();
  if (!role) throw notFound('角色不存在');
  if (role.code === 'super-admin') throw badRequest('超级管理员角色不可删除');
  const users = await db()('users').where({ role_id: id }).first();
  if (users) throw badRequest('该角色下仍有用户，请先调整用户角色');
  await db()('roles').where({ id }).del();
  invalidateRole(id);
  if (actor) await writeAudit(actor, 'role-delete', 'roles', id, { code: role.code, name: role.name });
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
