import { db } from '../../db/knex';
import { registry } from '../../registry';

export interface DashScope {
  allSpace: boolean;
  spaceIds: number[];
}

function mediaLite(f: Record<string, unknown>) {
  return {
    id: f.id,
    name: f.name,
    url: f.url,
    thumbUrl: f.thumb_url,
    mime: f.mime,
    size: Number(f.size || 0),
    createdAt: f.created_at,
  };
}

function inScope(ct: { spaceId: number | null }, scope: DashScope): boolean {
  if (scope.allSpace) return true;
  return ct.spaceId != null && scope.spaceIds.includes(ct.spaceId);
}

export async function getStats(scope: DashScope): Promise<Record<string, unknown>> {
  const k = db();
  let totalEntries = 0;
  let todayNew = 0;
  let scopedTypeCount = 0;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  for (const ct of registry.collections()) {
    if (!inScope(ct, scope)) continue;
    scopedTypeCount += 1;
    totalEntries += Number((await k(ct.tableName!).count('* as c').first())?.c || 0);
    todayNew += Number(
      (await k(ct.tableName!).where('created_at', '>=', startOfToday).count('* as c').first())?.c || 0,
    );
  }

  // 媒体统计按范围裁剪；非全空间视角不返回全局用户数（避免泄露系统规模）
  let mediaQ = k('media_files');
  if (!scope.allSpace) {
    mediaQ = scope.spaceIds.length ? mediaQ.whereIn('space_id', scope.spaceIds) : mediaQ.whereRaw('1 = 0');
  }
  const mediaFilesCount = Number((await mediaQ.clone().count('* as c').first())?.c || 0);
  const storage = await mediaQ.clone().sum('size as s').first();
  const storageBytes = Number(storage?.s || 0);
  const usersCount = scope.allSpace ? Number((await k('users').count('* as c').first())?.c || 0) : null;

  return {
    totalEntries,
    contentTypesCount: scope.allSpace ? registry.all().length : scopedTypeCount,
    mediaFilesCount,
    usersCount,
    storageBytes,
    todayNew,
  };
}

export async function getCharts(days = 30, scope: DashScope): Promise<Record<string, unknown>> {
  const k = db();

  const byType = [];
  for (const ct of registry.collections()) {
    if (!inScope(ct, scope)) continue;
    byType.push({ name: ct.name, count: Number((await k(ct.tableName!).count('* as c').first())?.c || 0) });
  }

  let mediaQ = k('media_files').select('mime');
  if (!scope.allSpace) {
    mediaQ = scope.spaceIds.length ? mediaQ.whereIn('space_id', scope.spaceIds) : mediaQ.whereRaw('1 = 0');
  }
  const media = await mediaQ;
  const dist: Record<string, number> = {};
  const catLabels: Record<string, string> = {
    image: '图片',
    video: '视频',
    audio: '音频',
    application: '文件',
    text: '文件',
  };
  for (const m of media) {
    const cat = String(m.mime).split('/')[0];
    const label = catLabels[cat] || '其他';
    dist[label] = (dist[label] || 0) + 1;
  }
  const byMediaType = Object.entries(dist).map(([name, count]) => ({ name, count }));

  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);
  const buckets: Record<string, number> = {};
  for (const ct of registry.collections()) {
    if (!inScope(ct, scope)) continue;
    const rows = await k(ct.tableName!).where('created_at', '>=', since).select('created_at');
    for (const r of rows) {
      const d = new Date(r.created_at);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      buckets[key] = (buckets[key] || 0) + 1;
    }
  }
  const dailyGrowth = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    dailyGrowth.push({ date: key, count: buckets[key] || 0 });
  }

  return { byType, byMediaType, dailyGrowth };
}

export async function getRecent(scope: DashScope): Promise<Record<string, unknown>> {
  const k = db();
  let mediaQ = k('media_files').select('*').orderBy('created_at', 'desc').limit(6);
  if (!scope.allSpace) {
    mediaQ = (
      scope.spaceIds.length ? mediaQ.whereIn('space_id', scope.spaceIds) : mediaQ.whereRaw('1 = 0')
    ) as typeof mediaQ;
  }
  const recentMedia = (await mediaQ).map(mediaLite);

  const recentEntries: Record<string, unknown>[] = [];
  for (const ct of registry.collections()) {
    if (!inScope(ct, scope)) continue;
    const titleField = ct.fields.find((f) => ['text', 'uid', 'email', 'enum'].includes(f.type));
    const rows = await k(ct.tableName!).select('*').orderBy('created_at', 'desc').limit(3);
    for (const r of rows) {
      recentEntries.push({
        id: r.id,
        typeName: ct.name,
        uid: ct.uid,
        title: titleField ? ((r[titleField.name] as string) ?? '#' + r.id) : '#' + r.id,
        createdAt: r.created_at,
      });
    }
  }
  recentEntries.sort((a, b) => Number(new Date(b.createdAt as string)) - Number(new Date(a.createdAt as string)));

  return { recentEntries: recentEntries.slice(0, 8), recentMedia };
}

/** 各空间内容/媒体统计（多前端管理视角）；仅返回可见范围内的空间 */
export async function getSpaceStats(scope: DashScope): Promise<Record<string, unknown>[]> {
  const k = db();
  const out: Record<string, unknown>[] = [];
  for (const space of registry.spacesList()) {
    if (!scope.allSpace && !scope.spaceIds.includes(space.id)) continue;
    const types = registry.typesInSpace(space.id);
    let entries = 0;
    for (const ct of types) {
      if (ct.tableName) entries += Number((await k(ct.tableName).count<{ c: number }>('* as c').first())?.c || 0);
    }
    const media = Number((await k('media_files').where({ space_id: space.id }).count<{ c: number }>('* as c').first())?.c || 0);
    out.push({ spaceId: space.id, name: space.name, prefix: space.prefix, typeCount: types.length, entries, media });
  }
  return out;
}

/** API 调用统计：令牌属系统级信息，仅全空间视角可见 */
export async function getApiUsage(scope: DashScope): Promise<Record<string, unknown>> {
  if (!scope.allSpace) return { totalRequests: 0, tokens: [] };
  const k = db();
  const sum = await k('api_tokens').sum<{ s: number }>('request_count as s').first();
  const tokens = await k('api_tokens')
    .select('id', 'name', 'request_count', 'last_used_at')
    .orderBy('request_count', 'desc')
    .limit(10);
  return {
    totalRequests: Number(sum?.s || 0),
    tokens: tokens.map((t) => ({
      id: t.id,
      name: t.name,
      requestCount: Number(t.request_count || 0),
      lastUsedAt: t.last_used_at,
    })),
  };
}
