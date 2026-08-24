import { db } from '../db/knex';
import { toJson } from './json';

export interface AuditActor {
  userId?: number | null;
  username?: string | null;
}

/**
 * 写入审计日志。所有管理侧敏感操作（内容、角色、用户、令牌、设置）
 * 统一走这里，保证操作可追溯。
 */
export async function writeAudit(
  actor: AuditActor,
  action: string,
  subject: string,
  subjectId?: string | number | null,
  meta?: unknown,
): Promise<void> {
  await db()('audit_logs').insert({
    user_id: actor.userId ?? null,
    username: actor.username ?? null,
    action,
    subject,
    subject_id: subjectId == null ? null : String(subjectId),
    meta: meta === undefined ? null : toJson(meta),
    created_at: new Date(),
  });
}
