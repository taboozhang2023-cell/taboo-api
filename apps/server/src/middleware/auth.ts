import type { NextFunction, Request, Response } from 'express';
import { db } from '../db/knex';
import { verifyToken } from '../lib/jwt';
import { generateTokenHash } from '../lib/password';
import { parseJson } from '../lib/json';
import { unauthorized } from '../lib/errors';
import { getCachedRole, setCachedRole } from '../lib/permission-cache';

export interface AuthContext {
  type: 'admin' | 'api-token';
  userId?: number;
  roleId?: number;
  roleCode?: string;
  permissions?: unknown[] | null;
  tokenId?: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
      user?: Record<string, unknown>;
    }
  }
}

/** 接受管理员 access token 或 API 令牌，二选一。 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(unauthorized());
      return;
    }
    const token = header.slice(7).trim();

    // 1) 管理员 JWT
    try {
      const payload = verifyToken(token) as Record<string, unknown>;
      if (payload.type === 'access') {
        const user = await db()('users').where({ id: Number(payload.sub) }).first();
        if (!user || !user.is_active) {
          next(unauthorized('账号不存在或已停用'));
          return;
        }
        // 角色信息走缓存：省掉每请求一次的 roles 查询与 JSON.parse
        let roleCode = '';
        let permissions: unknown[] | null = [];
        if (user.role_id != null) {
          const cached = getCachedRole(user.role_id);
          if (cached) {
            roleCode = cached.code;
            permissions = cached.permissions as unknown[] | null;
          } else {
            const role = await db()('roles').where({ id: user.role_id }).first();
            roleCode = role?.code || '';
            // 角色缺失或 permissions 数据异常时回落为空数组（无权限）；
            // 超级管理员的合法值就是 null，需保留全权语义。
            permissions = role ? parseJson<unknown[] | null>(role.permissions, role.code === 'super-admin' ? null : []) : [];
            setCachedRole(user.role_id, { code: roleCode, permissions });
          }
        }
        // 改密/重置密码后签发的截止时间：早于它的令牌一律拒绝（iat 为秒）
        const validAfter = user.token_valid_after ? new Date(user.token_valid_after).getTime() : 0;
        if (validAfter && Number((payload as { iat?: number }).iat || 0) * 1000 < validAfter) {
          next(unauthorized('登录状态已失效，请重新登录'));
          return;
        }
        req.auth = {
          type: 'admin',
          userId: user.id,
          roleId: user.role_id,
          roleCode,
          permissions,
        };
        req.user = user;
        next();
        return;
      }
    } catch {
      // 不是合法的管理员 token，尝试按 API 令牌处理
    }

    // 2) API 令牌
    const hash = generateTokenHash(token);
    const apiToken = await db()('api_tokens').where({ token_hash: hash }).first();
    if (!apiToken) {
      next(unauthorized('API 令牌无效'));
      return;
    }
    if (apiToken.expires_at && new Date(apiToken.expires_at).getTime() < Date.now()) {
      next(unauthorized('API 令牌已过期'));
      return;
    }
    // 计数与最近使用合并为一条 UPDATE；last_used_at 至多每分钟落库一次，
    // 高频调用下从「每请求 2 次写」降为「每请求 ≤1 次写」。
    const lastUsedPatch =
      !apiToken.last_used_at || Date.now() - new Date(apiToken.last_used_at).getTime() > 60_000
        ? { last_used_at: new Date() }
        : {};
    await db()('api_tokens')
      .where({ id: apiToken.id })
      .update({ request_count: db().raw('?? + 1', ['request_count']), ...lastUsedPatch });

    let permissions: unknown[] | null = parseJson(apiToken.permissions, null);
    if (apiToken.type === 'full-access' && apiToken.role_id) {
      const cached = getCachedRole(apiToken.role_id);
      if (cached) {
        permissions = cached.permissions as unknown[] | null;
      } else {
        const role = await db()('roles').where({ id: apiToken.role_id }).first();
        // 同上：角色缺失/数据异常时不再意外获得全部权限
        permissions = role ? parseJson(role.permissions, role.code === 'super-admin' ? null : []) : [];
        setCachedRole(apiToken.role_id, { code: role?.code || '', permissions });
      }
    }

    req.auth = { type: 'api-token', permissions, tokenId: apiToken.id };
    next();
  } catch (e) {
    next(unauthorized());
  }
}
