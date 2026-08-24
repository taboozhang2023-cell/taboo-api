import fs from 'node:fs';
import path from 'node:path';
import knex, { type Knex } from 'knex';
import { env, resolvePath } from '../config/env';

let _db: Knex | null = null;

export function createKnex(): Knex {
  const client = env.dbClient;
  if (client === 'sqlite') {
    const filename = resolvePath(env.dbFilename);
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    return knex({
      client: 'better-sqlite3',
      connection: { filename },
      useNullAsDefault: true,
      pool: { min: 1, max: 1 },
    });
  }
  if (client === 'mysql') {
    return knex({
      client: 'mysql2',
      connection: {
        host: env.dbHost,
        port: env.dbPort || 3306,
        database: env.dbName,
        user: env.dbUser,
        password: env.dbPassword,
        charset: 'utf8mb4',
      },
      pool: { min: 1, max: 10 },
    });
  }
  return knex({
    client: 'pg',
    connection: {
      host: env.dbHost,
      port: env.dbPort || 5432,
      database: env.dbName,
      user: env.dbUser,
      password: env.dbPassword,
    },
    pool: { min: 1, max: 10 },
  });
}

export function db(): Knex {
  if (!_db) _db = createKnex();
  return _db;
}
