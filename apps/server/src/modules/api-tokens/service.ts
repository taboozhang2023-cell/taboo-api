import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { generateToken, generateTokenHash } from '../../lib/password';
import { parseJson, toJson } from '../../lib/json';
import { badRequest, notFound } from '../../lib/errors';
import { permissionsSchema, type Permission } from '../../lib/permissions';
import { writeAudit, type AuditActor } from '../../lib/audit';

function serialize(t: Record<string, unknown>) {
  return {
    id: t.id,
    name: t.name,
    type: t.type,
    roleId: t.role_id,
    permissions: parseJson(t.permissions, null),
    expiresAt: t.expires_at,
    lastUsedAt: t.last_used_at,
    createdAt: t.created_at,
  };
}

export async function listTokens() {
  const rows = await db()('api_tokens').select('*').orderBy('id', 'desc');
  const roles = await db()('roles').select('id', 'name', 'code');
  const roleMap = new Map(roles.map((r) => [r.id, r]));
  return rows.map((t) => ({ ...serialize(t), role: t.role_id ? roleMap.get(t.role_id) || null : null }));
}

export async function createToken(input: {
  name: string;
  type?: 'full-access' | 'custom';
  roleId?: number | null;
  permissions?: Permission[] | null;
  expiresAt?: string | null;
}, actor: AuditActor) {
  if (!input.name) throw badRequest('令牌名称必填');
  const token = generateToken();
  const hash = generateTokenHash(token);
  const type = input.type === 'custom' ? 'custom' : 'full-access';

  const id = await insertAndGetId('api_tokens', {
    name: input.name,
    token_hash: hash,
    type,
    role_id: type === 'full-access' ? input.roleId || null : null,
    permissions: type === 'custom' ? toJson(permissionsSchema.parse(input.permissions ?? [])) : null,
    expires_at: input.expiresAt ? new Date(input.expiresAt) : null,
    created_by: typeof actor.userId === 'number' ? actor.userId : null,
  });
  // 审计：只记名称与类型，绝不记录令牌明文
  await writeAudit(actor, 'token-create', 'api-tokens', id, { name: input.name, type, roleId: input.roleId ?? null });
  return { id, name: input.name, token, type, expiresAt: input.expiresAt || null };
}

export async function revokeToken(id: number, actor?: AuditActor) {
  const t = await db()('api_tokens').where({ id }).first();
  if (!t) throw notFound('令牌不存在');
  await db()('api_tokens').where({ id }).del();
  if (actor) await writeAudit(actor, 'token-revoke', 'api-tokens', id, { name: t.name, type: t.type });
}
