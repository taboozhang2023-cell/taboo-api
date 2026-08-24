import { db } from './knex';

export async function ensureSystemSchema(): Promise<void> {
  const k = db();

  // ===== 轻量增量迁移（为已有库补充新列）=====
  if (await k.schema.hasTable('users')) {
    if (!(await k.schema.hasColumn('users', 'token_valid_after'))) {
      await k.schema.alterTable('users', (t) => t.timestamp('token_valid_after').nullable());
    }
  }

  // 多空间改造前的旧库媒体表没有 space_id，插入文件夹/文件时会直接报错
  for (const table of ['media_folders', 'media_files'] as const) {
    if (await k.schema.hasTable(table)) {
      if (!(await k.schema.hasColumn(table, 'space_id'))) {
        await k.schema.alterTable(table, (t) => t.integer('space_id').nullable().index());
      }
    }
  }


  if (!(await k.schema.hasTable('roles'))) {
    await k.schema.createTable('roles', (t) => {
      t.increments('id').primary();
      t.string('name').notNullable().unique();
      t.string('code').notNullable().unique();
      t.string('description').nullable();
      t.boolean('is_default').notNullable().defaultTo(false);
      t.text('permissions').nullable();
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('users'))) {
    await k.schema.createTable('users', (t) => {
      t.increments('id').primary();
      t.string('username').notNullable().unique();
      t.string('email').nullable().unique();
      t.string('phone').nullable().unique();
      t.string('password_hash').notNullable();
      t.integer('role_id').nullable();
      t.integer('avatar_media_id').nullable();
      t.boolean('is_active').notNullable().defaultTo(true);
      t.boolean('must_change_password').notNullable().defaultTo(false);
      // 该时间点之后签发的令牌才有效；改密/重置密码时刷新，使旧令牌立即失效
      t.timestamp('token_valid_after').nullable();
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('api_tokens'))) {
    await k.schema.createTable('api_tokens', (t) => {
      t.increments('id').primary();
      t.string('name').notNullable();
      t.string('token_hash').notNullable().unique();
      t.integer('role_id').nullable();
      t.string('type').notNullable().defaultTo('full-access');
      t.text('permissions').nullable();
      t.timestamp('expires_at').nullable();
      t.timestamp('last_used_at').nullable();
      t.integer('request_count').notNullable().defaultTo(0);
      t.integer('created_by').nullable();
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('api_spaces'))) {
    await k.schema.createTable('api_spaces', (t) => {
      t.increments('id').primary();
      t.string('name').notNullable();
      t.string('prefix').notNullable().unique();
      t.string('description').nullable();
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('content_types'))) {
    await k.schema.createTable('content_types', (t) => {
      t.increments('id').primary();
      t.string('uid').notNullable().unique();
      t.string('kind').notNullable();
      t.string('name').notNullable();
      t.string('singular_name').notNullable();
      t.string('plural_name').notNullable();
      t.text('description').nullable();
      t.string('table_name').nullable();
      t.integer('space_id').nullable();
      t.text('options').nullable();
      t.text('view_config').nullable();
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('fields'))) {
    await k.schema.createTable('fields', (t) => {
      t.increments('id').primary();
      t.integer('content_type_id').notNullable().index();
      t.string('name').notNullable();
      t.string('label').notNullable();
      t.string('type').notNullable();
      t.text('options').nullable();
      t.integer('order').notNullable().defaultTo(0);
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('media_folders'))) {
    await k.schema.createTable('media_folders', (t) => {
      t.increments('id').primary();
      t.string('name').notNullable();
      t.integer('parent_id').nullable();
      t.string('path').notNullable().defaultTo('/');
      t.integer('space_id').nullable().index();
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('media_files'))) {
    await k.schema.createTable('media_files', (t) => {
      t.increments('id').primary();
      t.string('name').notNullable();
      t.string('original_name').notNullable();
      t.string('mime').notNullable();
      t.string('extension').notNullable();
      t.bigInteger('size').notNullable().defaultTo(0);
      t.integer('width').nullable();
      t.integer('height').nullable();
      t.integer('folder_id').nullable();
      t.integer('space_id').nullable();
      t.string('storage_path').notNullable();
      t.string('url').notNullable();
      t.string('thumb_url').nullable();
      t.string('alt').nullable();
      t.string('caption').nullable();
      t.integer('created_by').nullable();
      t.timestamps(true, true);
    });
  }

  if (!(await k.schema.hasTable('settings'))) {
    await k.schema.createTable('settings', (t) => {
      t.string('key').primary();
      t.text('value').nullable();
      t.timestamp('updated_at').nullable();
    });
  }

  if (!(await k.schema.hasTable('audit_logs'))) {
    await k.schema.createTable('audit_logs', (t) => {
      t.increments('id').primary();
      t.integer('user_id').nullable();
      t.string('username').nullable();
      t.string('action').notNullable();
      t.string('subject').notNullable();
      t.string('subject_id').nullable();
      t.text('meta').nullable();
      t.timestamp('created_at').nullable();
    });
  }

  // ===== 旧媒体数据空间归属回填 =====
  // 此时 api_spaces 已确保存在；把无归属的历史文件夹/文件挂到最早创建的空间
  // （多空间之前只有一个默认空间）。幂等：无空值时 UPDATE 影响 0 行。
  if (await k.schema.hasTable('api_spaces')) {
    for (const table of ['media_folders', 'media_files'] as const) {
      if ((await k.schema.hasTable(table)) && (await k.schema.hasColumn(table, 'space_id'))) {
        await k(table).whereNull('space_id').update({ space_id: k.raw('(select min(id) from api_spaces)') as never });
      }
    }
  }
}
