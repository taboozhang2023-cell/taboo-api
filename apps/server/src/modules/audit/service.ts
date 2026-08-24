import { db } from '../../db/knex';
import { parseJson } from '../../lib/json';

function serialize(l: Record<string, unknown>) {
  return {
    id: l.id,
    userId: l.user_id,
    username: l.username,
    action: l.action,
    subject: l.subject,
    subjectId: l.subject_id,
    meta: parseJson(l.meta, null),
    createdAt: l.created_at,
  };
}

export async function listLogs(query: {
  page?: number;
  pageSize?: number;
  action?: string;
  subject?: string;
  username?: string;
}) {
  const k = db();
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));

  let q = k('audit_logs');
  if (query.action) q = q.where({ action: query.action });
  if (query.subject) q = q.where({ subject: query.subject });
  if (query.username) q = q.where('username', 'like', `%${query.username}%`);

  const total = Number((await q.clone().count<{ c: number }>('* as c').first())?.c || 0);
  const rows = await q.select('*').orderBy('id', 'desc').offset((page - 1) * pageSize).limit(pageSize);
  return { data: rows.map(serialize), meta: { pagination: { page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)), total } } };
}
