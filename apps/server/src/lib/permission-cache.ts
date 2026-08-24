/**
 * 角色权限进程内缓存。
 * 每个已认证请求原本都要查一次 roles 表并 JSON.parse 权限；
 * 缓存后省掉这次查询与解析。TTL 30 秒兜底，角色变更时主动失效，
 * 直接改数据库的极端情况最多延迟 30 秒生效。
 */

export interface RoleCacheEntry {
  code: string;
  /** 解析后的权限：null = 全部权限（超管），数组 = 明细 */
  permissions: unknown;
}

const CACHE_TTL_MS = 30_000;
const cache = new Map<number, { entry: RoleCacheEntry; at: number }>();

export function getCachedRole(roleId: number): RoleCacheEntry | undefined {
  const hit = cache.get(roleId);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(roleId);
    return undefined;
  }
  return hit.entry;
}

export function setCachedRole(roleId: number, entry: RoleCacheEntry): void {
  cache.set(roleId, { entry, at: Date.now() });
}

/** 角色权限发生变化时调用，立即失效缓存 */
export function invalidateRole(roleId: number): void {
  cache.delete(roleId);
}
