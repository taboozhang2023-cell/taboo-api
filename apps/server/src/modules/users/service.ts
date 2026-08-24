import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { hashPassword } from '../../lib/password';
import { badRequest, conflict, notFound } from '../../lib/errors';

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

export async function createUser(input: {
  username: string;
  email?: string | null;
  phone?: string | null;
  password: string;
  roleId: number | null;
  isActive?: boolean;
}) {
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

  const id = await insertAndGetId('users', {
    username: input.username,
    email: input.email || null,
    phone: input.phone || null,
    password_hash: await hashPassword(input.password),
    role_id: input.roleId,
    is_active: input.isActive !== false,
    must_change_password: true,
  });
  return serialize(await k('users').where({ id }).first());
}

export async function updateUser(
  id: number,
  input: { username?: string; email?: string | null; phone?: string | null; roleId?: number | null; isActive?: boolean },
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
  if (input.roleId !== undefined) patch.role_id = input.roleId;
  if (input.isActive !== undefined) patch.is_active = input.isActive;

  await k('users').where({ id }).update(patch);
  return serialize(await k('users').where({ id }).first());
}

export async function deleteUser(id: number, currentUserId: number) {
  if (id === currentUserId) throw badRequest('不能删除当前登录的账号');
  const user = await db()('users').where({ id }).first();
  if (!user) throw notFound('用户不存在');
  await db()('users').where({ id }).del();
}

export async function resetPassword(id: number, newPassword: string) {
  const user = await db()('users').where({ id }).first();
  if (!user) throw notFound('用户不存在');
  if (!newPassword || String(newPassword).length < 6) throw badRequest('新密码长度至少 6 位');
  await db()('users').where({ id }).update({
    password_hash: await hashPassword(newPassword),
    must_change_password: true,
  });
}
