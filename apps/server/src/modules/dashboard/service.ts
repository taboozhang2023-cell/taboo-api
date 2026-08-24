import { db } from '../../db/knex';
import { registry } from '../../registry';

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

export async function getStats() {
  const k = db();
  let totalEntries = 0;
  let todayNew = 0;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  for (const ct of registry.collections()) {
    totalEntries += Number((await k(ct.tableName!).count('* as c').first())?.c || 0);
    todayNew += Number(
      (await k(ct.tableName!).where('created_at', '>=', startOfToday).count('* as c').first())?.c || 0,
    );
  }

  const mediaFilesCount = Number((await k('media_files').count('* as c').first())?.c || 0);
  const usersCount = Number((await k('users').count('* as c').first())?.c || 0);
  const storage = await k('media_files').sum('size as s').first();
  const storageBytes = Number(storage?.s || 0);

  return {
    totalEntries,
    contentTypesCount: registry.all().length,
    mediaFilesCount,
    usersCount,
    storageBytes,
    todayNew,
  };
}

export async function getCharts(days = 30) {
  const k = db();

  const byType = [];
  for (const ct of registry.collections()) {
    byType.push({ name: ct.name, count: Number((await k(ct.tableName!).count('* as c').first())?.c || 0) });
  }

  const media = await k('media_files').select('mime');
  const dist: Record<string, number> = {};
  const catLabels: Record<string, string> = {
    image: '图片',
    video: '视频',
    audio: '音频',
    application: '文件',
    text: '文件',
  };
  for (const m of media) {
    const cat = m.mime.split('/')[0];
    const label = catLabels[cat] || '其他';
    dist[label] = (dist[label] || 0) + 1;
  }
  const byMediaType = Object.entries(dist).map(([name, count]) => ({ name, count }));

  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);
  const buckets: Record<string, number> = {};
  for (const ct of registry.collections()) {
    const rows = await k(ct.tableName!).where('created_at', '>=', since).select('created_at');
    for (const r of rows) {
      const d = new Date(r.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      buckets[key] = (buckets[key] || 0) + 1;
    }
  }
  const dailyGrowth = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    dailyGrowth.push({ date: key, count: buckets[key] || 0 });
  }

  return { byType, byMediaType, dailyGrowth };
}

export async function getRecent() {
  const k = db();
  const recentMedia = (await k('media_files').select('*').orderBy('created_at', 'desc').limit(6)).map(mediaLite);

  const recentEntries: Record<string, unknown>[] = [];
  for (const ct of registry.collections()) {
    const titleField = ct.fields.find((f) => ['text', 'uid', 'email', 'enum'].includes(f.type));
    const rows = await k(ct.tableName!).select('*').orderBy('created_at', 'desc').limit(3);
    for (const r of rows) {
      recentEntries.push({
        id: r.id,
        typeName: ct.name,
        uid: ct.uid,
        title: titleField ? (r[titleField.name] ?? `#${r.id}`) : `#${r.id}`,
        createdAt: r.created_at,
      });
    }
  }
  recentEntries.sort((a, b) => Number(new Date(b.createdAt as string)) - Number(new Date(a.createdAt as string)));

  return { recentEntries: recentEntries.slice(0, 8), recentMedia };
}

/** 各空间内容/媒体统计（多前端管理视角） */
export async function getSpaceStats() {
  const k = db();
  const out: Record<string, unknown>[] = [];
  for (const space of registry.spacesList()) {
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

/** API 调用统计：全部请求数 + 最近使用的令牌 */
export async function getApiUsage() {
  const k = db();
  const sum = await k('api_tokens').sum<{ s: number }>('request_count as s').first();
  const tokens = await k('api_tokens').select('id', 'name', 'request_count', 'last_used_at').orderBy('request_count', 'desc').limit(10);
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
