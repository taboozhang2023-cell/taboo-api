import { z } from 'zod';

export type PermissionAction = 'create' | 'read' | 'update' | 'delete';

export interface Permission {
  action: PermissionAction;
  subject: string;
}

/**
 * permissions 为 null 表示「全部权限」（超级管理员）；为数组时按 action+subject 匹配。
 * subject 通配规则：
 * - `*`：全部「空间级」subject（含冒号，如 blog:api::article.article、blog:media）；
 *   系统模块（settings/users/roles/api-tokens/content-types）不含冒号，必须显式授权，
 *   防止内容类角色借 `*` 通配获得用户/角色/令牌等管理权限。
 * - `blog:*`：空间前缀通配（匹配以 `blog:` 开头的 subject）
 * - 其它：精确匹配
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

/** 单条权限入参校验（roles / api-tokens 共用） */
export const permissionSchema = z.object({
  action: z.enum(['create', 'read', 'update', 'delete']),
  subject: z.string().min(1).max(200),
});

export const permissionsSchema = z.array(permissionSchema).max(2000);

/** 系统级 subject（不含空间） */
export const SYSTEM_SUBJECTS = [
  { key: 'settings', label: '设置' },
  { key: 'users', label: '用户' },
  { key: 'roles', label: '角色' },
  { key: 'api-tokens', label: 'API 令牌' },
  { key: 'content-types', label: '内容构建器' },
];
