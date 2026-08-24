import { z } from 'zod';

// 核心类型与判断逻辑统一收编到 @taboo/shared，前后端共享同一实现
export { hasPermission, type Permission, type PermissionAction } from '@taboo/shared';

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
