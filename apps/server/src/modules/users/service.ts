import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { hashPassword } from '../../lib/password';
import { badRequest, conflict, forbidden, notFound } from '../../lib/errors';
import { writeAudit } from '../../lib/audit';

/** 操作者上下文：用于角色层级保护 */
export interface Actor {
  userId: number;
  roleCode: string;
  username?: string | null;
}

async function findRole(roleId: number | null | undefined) {
  if (roleId == null) return null;
  return db()('roles').where({ id: roleId }).first();
}

function isSuperRole(role: { code?: string } | null): boolean {
  return role?.code === 'super-admin';
}

/** 仅超级管理员可创建/管理超级管理员账号 */
function assertCanManageSuper(actor: Actor, targetRole: { code?: string } | null, newRole?: { code?: string } | null) {
  if (actor.roleCode !== 'super-admin' && (isSuperRole(targetRole) || isSuperRole(newRole ?? null))) {
    throw forbidden('仅超级管理员可管理超级管理员账号');
  }
}

/** 保证系统中至少保留一个启用状态的超级管理员（排除 excludeUserId） */
async function assertRemainingActiveSuper(excludeUserId?: number) {
  const superRole = await db()('roles').where({ code: 'super-admin' }).first();
  if (!superRole) return;
  let q = db()('users').where({ role_id: superRole.id, is_active: true });
  if (excludeUserId != null) q = q.whereNot('id', excludeUserId);
  const other = await q.count<{ c: number }>('* as c').first();
  if (Number(other?.c || 0) === 0) throw badRequest('系统至少需要保留一个启用状态的超级管理员账号');
}

function serialize(u: Record<string, unknown>) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    phone: u.phone,
    avatarMediaId: u.avatar_media_id,
    isActive: !!u.is_active,
    mustChangePassword: !!u.must_change_password,
    roleId: u.role_id,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  };
}

export async function listUsers() {
  const rows = await db()('users').select('*').orderBy('id', 'asc');
  const roles = await db()('roles').select('id', 'name', 'code');
  const roleMap = new Map(roles.map((r) => [r.id, r]));
  return rows.map((u) => ({ ...serialize(u), role: u.role_id ? roleMap.get(u.role_id) || null : null }));
}

export async function createUser(
  input: {
    username: string;
    email?: string | null;
    phone?: string | null;
    password: string;
    roleId: number | null;
    isActive?: boolean;
  },
  actor: Actor,
) {
  const k = db();
  if (!input.username || !input.password) throw badRequest('用户名和密码必填');
  if (String(input.password).length < 6) throw badRequest('密码长度至少 6 位');

  if (input.email) {
    const dup = await k('users').where({ email: input.email }).first();
    if (dup) throw conflict('该邮箱已被使用');
  }
  if (input.phone) {
    const dup = await k('users').where({ phone: input.phone }).first();
    if (dup) throw conflict('该手机号已被使用');
  }
  const dupName = await k('users').where({ username: input.username }).first();
  if (dupName) throw conflict('该用户名已存在');

  const newRole = await findRole(input.roleId);
  if (input.roleId != null && !newRole) throw badRequest('所选角色不存在');
  assertCanManageSuper(actor, null, newRole);

  const id = await insertAndGetId('users', {
    username: input.username,
    email: input.email || null,
    phone: input.phone || null,
    password_hash: await hashPassword(input.password),
    role_id: input.roleId,
    is_active: input.isActive !== false,
    must_change_password: true,
  });
  await writeAudit(actor, 'user-create', 'users', id, { username: input.username, roleId: input.roleId ?? null });
  return serialize(await k('users').where({ id }).first());
}

export async function updateUser(
  id: number,
  input: { username?: string; email?: string | null; phone?: string | null; roleId?: number | null; isActive?: boolean },
  actor: Actor,
) {
  const k = db();
  const user = await k('users').where({ id }).first();
  if (!user) throw notFound('用户不存在');

  const patch: Record<string, unknown> = {};
  if (input.username !== undefined && input.username !== user.username) {
    const dup = await k('users').where({ username: input.username }).whereNot('id', id).first();
    if (dup) throw conflict('该用户名已存在');
    patch.username = input.username;
  }
  if (input.email !== undefined) {
    if (input.email) {
      const dup = await k('users').where({ email: input.email }).whereNot('id', id).first();
      if (dup) throw conflict('该邮箱已被使用');
    }
    patch.email = input.email || null;
  }
  if (input.phone !== undefined) {
    if (input.phone) {
      const dup = await k('users').where({ phone: input.phone }).whereNot('id', id).first();
      if (dup) throw conflict('该手机号已被使用');
    }
    patch.phone = input.phone || null;
  }

  // ===== 角色层级与自我保护 =====
  const targetRole = await findRole(user.role_id);
  const newRole = input.roleId !== undefined ? await findRole(input.roleId) : null;
  if (input.roleId != null && !newRole) throw badRequest('所选角色不存在');
  assertCanManageSuper(actor, targetRole, newRole);
  if (id === actor.userId) {
    if (input.isActive === false) throw badRequest('不能停用当前登录的账号');
    if (input.roleId !== undefined && Number(input.roleId) !== Number(user.role_id)) {
      throw badRequest('不能修改自己的角色');
    }
  }
  const demotingOrDisablingSuper = isSuperRole(targetRole) && (Boolean(newRole && !isSuperRole(newRole)) || input.isActive === false);
  if (demotingOrDisablingSuper) await assertRemainingActiveSuper(id);

  if (input.roleId !== undefined) patch.role_id = input.roleId;
  if (input.isActive !== undefined) patch.is_active = input.isActive;

  await k('users').where({ id }).update(patch);
  // 审计：记录改了哪些字段，角色调整记录前后值
  await writeAudit(actor, 'user-update', 'users', id, {
    username: user.username,
    changedFields: Object.keys(patch),
    roleBefore: targetRole?.code ?? null,
    roleAfter: newRole?.code ?? (input.roleId === null ? null : undefined),
    isActiveAfter: input.isActive,
  });
  return serialize(await k('users').where({ id }).first());
}

export async function deleteUser(id: number, currentUserId: number, actor?: Actor) {
  if (id === currentUserId) throw badRequest('不能删除当前登录的账号');
  const user = await db()('users').where({ id }).first();
  if (!user) throw notFound('用户不存在');
  const targetRole = await findRole(user.role_id);
  if (actor) assertCanManageSuper(actor, targetRole);
  if (isSuperRole(targetRole)) await assertRemainingActiveSuper(id);
  await db()('users').where({ id }).del();
  if (actor) {
    await writeAudit(actor, 'user-delete', 'users', id, { username: user.username, roleCode: targetRole?.code ?? null });
  }
}

export async function resetPassword(id: number, newPassword: string, actor?: Actor) {
  const user = await db()('users').where({ id }).first();
  if (!user) throw notFound('用户不存在');
  if (actor) assertCanManageSuper(actor, await findRole(user.role_id));
  if (!newPassword || String(newPassword).length < 6) throw badRequest('新密码长度至少 6 位');
  await db()('users').where({ id }).update({
    password_hash: await hashPassword(newPassword),
    must_change_password: true,
    // 被重置方所有已签发令牌立即失效（下一整秒起算，原因见 auth/changePassword）
    token_valid_after: new Date((Math.floor(Date.now() / 1000) + 1) * 1000),
  });
  if (actor) {
    await writeAudit(actor, 'user-reset-password', 'users', id, { username: user.username });
  }
}
