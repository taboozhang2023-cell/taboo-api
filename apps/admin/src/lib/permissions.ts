export type PermissionAction = 'create' | 'read' | 'update' | 'delete';

export interface Permission {
  action: PermissionAction;
  subject: string;
}

/**
 * 与后端 apps/server/src/lib/permissions.ts 保持一致的判断逻辑：
 * - permissions 为 null 表示全部权限（超级管理员）
 * - '*' 只通配「空间级」subject（含冒号）；系统模块必须显式授权
 * - '{prefix}:*' 通配该空间全部 subject
 */
export function hasPermission(
  permissions: Permission[] | null | undefined,
  action: PermissionAction,
  subject: string,
): boolean {
  if (permissions === null) return true;
  if (!Array.isArray(permissions)) return false;
  return permissions.some((p) => {
    if (p.action !== action) return false;
    if (p.subject === '*') return subject.includes(':');
    if (p.subject === subject) return true;
    if (p.subject.endsWith(':*') && subject.startsWith(p.subject.slice(0, -1))) return true;
    return false;
  });
}

/** 是否对任意「空间级」subject 拥有指定操作权限（用于内容/媒体类菜单可见性） */
export function hasAnySpacePermission(
  permissions: Permission[] | null | undefined,
  action: PermissionAction,
): boolean {
  if (!Array.isArray(permissions)) return false;
  return permissions.some((p) => p.action === action && p.subject.includes(':'));
}

/** 是否对给定系统模块（不含冒号的 subject）中任一项拥有指定操作权限 */
export function hasAnySystemPermission(
  permissions: Permission[] | null | undefined,
  subjects: string[],
  action: PermissionAction = 'read',
): boolean {
  if (!Array.isArray(permissions)) return false;
  return permissions.some((p) => p.action === action && !p.subject.includes(':') && subjects.includes(p.subject));
}
