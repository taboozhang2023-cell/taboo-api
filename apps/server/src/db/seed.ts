import { hashPassword } from '../lib/password';
import { toJson } from '../lib/json';
import { env } from '../config/env';
import { db } from './knex';

export async function seed(): Promise<void> {
  const k = db();

  // 默认空间（v2 必备，保证 /api/{空间}/{类型} 有落点）
  const spaceCount = await k('api_spaces').count<{ c: number }>('* as c').first();
  if (Number(spaceCount?.c || 0) === 0) {
    await k('api_spaces').insert({
      name: '默认空间',
      prefix: 'default',
      description: '系统默认空间',
    });
  }

  const roleCount = await k('roles').count<{ c: number }>('* as c').first();
  if (Number(roleCount?.c || 0) === 0) {
    await k('roles').insert([
      {
        name: '超级管理员',
        code: 'super-admin',
        description: '拥有全部权限',
        is_default: true,
        permissions: null,
      },
      {
        name: '内容编辑',
        code: 'editor',
        description: '示例角色：可读取/新建/编辑全部内容，不可删除',
        is_default: false,
        permissions: toJson([
          { action: 'read', subject: '*' },
          { action: 'create', subject: '*' },
          { action: 'update', subject: '*' },
        ]),
      },
    ]);
  }

  const superRole = await k('roles').where({ code: 'super-admin' }).first();
  const userCount = await k('users').count<{ c: number }>('* as c').first();
  if (Number(userCount?.c || 0) === 0) {
    const hash = await hashPassword(env.adminPassword);
    await k('users').insert({
      username: env.adminUsername,
      email: env.adminEmail,
      phone: null,
      password_hash: hash,
      role_id: superRole?.id ?? null,
      is_active: true,
      must_change_password: true,
    });
  }

  const defaults: Record<string, unknown> = {
    'media.library': {
      allowedTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf', 'text/*', 'application/zip', 'application/json'],
      maxFileSizeMb: env.maxUploadMb,
      generateThumbnails: true,
      thumbnailSize: 400,
    },
    'appearance.theme': 'system',
  };
  for (const [key, value] of Object.entries(defaults)) {
    const exists = await k('settings').where({ key }).first();
    if (!exists) {
      await k('settings').insert({ key, value: toJson(value), updated_at: new Date() });
    }
  }
}
