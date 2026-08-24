import { db } from '../../db/knex';
import { signAccessToken, signRefreshToken, verifyToken } from '../../lib/jwt';
import { hashPassword, verifyPassword } from '../../lib/password';
import { parseJson } from '../../lib/json';
import { badRequest, notFound, unauthorized } from '../../lib/errors';

function serializeUser(user: Record<string, unknown>, role: Record<string, unknown> | undefined) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    avatarMediaId: user.avatar_media_id,
    isActive: !!user.is_active,
    mustChangePassword: !!user.must_change_password,
    role: role
      ? { id: role.id, name: role.name, code: role.code }
      : null,
    roleCode: role?.code || '',
    // 权限列表（null = 全部权限，仅超级管理员）；供前端按权限渲染菜单与空间切换
    permissions: role ? parseJson(role.permissions, role.code === 'super-admin' ? null : []) : [],
  };
}

export async function login(identifier: string, password: string, rememberMe: boolean) {
  const k = db();
  const user = await k('users')
    .where({ username: identifier })
    .orWhere({ email: identifier })
    .orWhere({ phone: identifier })
    .first();
  if (!user) throw unauthorized('账号或密码错误');
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) throw unauthorized('账号或密码错误');
  if (!user.is_active) throw unauthorized('账号已停用，请联系管理员');

  const role = user.role_id ? await k('roles').where({ id: user.role_id }).first() : undefined;
  const token = signAccessToken({
    sub: user.id,
    username: user.username,
    roleId: user.role_id,
    roleCode: role?.code || '',
  });
  const refreshToken = signRefreshToken(user.id);

  return {
    token,
    refreshToken: rememberMe ? refreshToken : undefined,
    user: serializeUser(user, role),
  };
}

export async function refresh(refreshToken: string) {
  let payload: { sub?: number; type?: string; iat?: number };
  try {
    payload = verifyToken(refreshToken) as { sub?: number; type?: string };
  } catch {
    throw unauthorized('登录状态已失效，请重新登录');
  }
  if (payload.type !== 'refresh' || !payload.sub) throw unauthorized('登录状态已失效，请重新登录');

  const user = await db()('users').where({ id: payload.sub }).first();
  if (!user || !user.is_active) throw unauthorized('账号不存在或已停用');
  // 改密后旧刷新令牌不可再续签（iat 为秒）
  const validAfter = user.token_valid_after ? new Date(user.token_valid_after).getTime() : 0;
  if (validAfter && Number(payload.iat || 0) * 1000 < validAfter) {
    throw unauthorized('登录状态已失效，请重新登录');
  }
  const role = user.role_id ? await db()('roles').where({ id: user.role_id }).first() : undefined;
  const token = signAccessToken({
    sub: user.id,
    username: user.username,
    roleId: user.role_id,
    roleCode: role?.code || '',
  });
  return { token, user: serializeUser(user, role) };
}

export async function getMe(userId: number) {
  const user = await db()('users').where({ id: userId }).first();
  if (!user) throw notFound('用户不存在');
  const role = user.role_id ? await db()('roles').where({ id: user.role_id }).first() : undefined;
  return serializeUser(user, role);
}

export async function changePassword(userId: number, oldPassword: string, newPassword: string) {
  const user = await db()('users').where({ id: userId }).first();
  if (!user) throw notFound('用户不存在');
  const ok = await verifyPassword(oldPassword, user.password_hash);
  if (!ok) throw badRequest('原密码不正确');
  if (!newPassword || String(newPassword).length < 6) throw badRequest('新密码长度至少 6 位');
  if (newPassword === oldPassword) throw badRequest('新密码不能与原密码相同');
  const hash = await hashPassword(newPassword);
  await db()('users').where({ id: userId }).update({
    password_hash: hash,
    must_change_password: false,
    // 使该用户所有已签发令牌立即失效。
    // JWT 的 iat 只有秒级精度，无法区分同一秒内签发的新旧令牌，
    // 因此有效期从「下一整秒」起算：当前秒内的一切旧令牌立即作废，
    // 改密后重新登录（必然在下一秒之后）即可正常使用。
    token_valid_after: new Date((Math.floor(Date.now() / 1000) + 1) * 1000),
  });
}
