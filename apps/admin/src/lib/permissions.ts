// 核心类型与判断逻辑统一收编到 @taboo/shared，前后端共享同一实现
import type { Permission, PermissionAction } from '@taboo/shared';
export { hasPermission, type Permission, type PermissionAction } from '@taboo/shared';

/** 是否对任意「空间级」subject 拥有指定操作权限（用于内容/媒体类菜单可见性） */
export function hasAnySpacePermission(
  permissions: Permission[] | null | undefined,
  action: PermissionAction,
): boolean {
  // 超管 permissions 为 null = 全部权限，与 hasPermission 的语义保持一致
  if (permissions === null) return true;
  if (!Array.isArray(permissions)) return false;
  return permissions.some((p) => p.action === action && p.subject.includes(':'));
}

/** 是否对给定系统模块（不含冒号的 subject）中任一项拥有指定操作权限 */
export function hasAnySystemPermission(
  permissions: Permission[] | null | undefined,
  subjects: string[],
  action: PermissionAction = 'read',
): boolean {
  if (permissions === null) return true;
  if (!Array.isArray(permissions)) return false;
  return permissions.some((p) => p.action === action && !p.subject.includes(':') && subjects.includes(p.subject));
}
