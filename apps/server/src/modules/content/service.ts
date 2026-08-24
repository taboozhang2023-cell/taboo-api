import type { Knex } from 'knex';
import type { LoadedContentType, LoadedField } from '../../registry';
import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { registry } from '../../registry';
import { parseJson, toJson } from '../../lib/json';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { hashPassword, randomString } from '../../lib/password';
import { ulid } from '../../lib/ulid';
import { joinTableName } from '../schema-builder/service';

export interface Ctx {
  stripPrivate: boolean;
  populate: string[];
  withDeleted?: boolean;
  isAdmin: boolean;
  userId?: number | null;
  username?: string | null;
}

const toIso = (v: unknown): string | null =>
  v == null ? null : new Date(v as string | number | Date).toISOString();

// ============ 审计 ============

export async function logAudit(
  ctx: Pick<Ctx, 'userId' | 'username'>,
  action: string,
  subject: string,
  subjectId?: string | number | null,
  meta?: unknown,
): Promise<void> {
  await db()('audit_logs').insert({
    user_id: ctx.userId ?? null,
    username: ctx.username ?? null,
    action,
    subject,
    subject_id: subjectId == null ? null : String(subjectId),
    meta: meta === undefined ? null : toJson(meta),
    created_at: new Date(),
  });
}

// ============ 序列化 ============

function serializeScalar(f: LoadedField, value: unknown): unknown {
  if (value === null || value === undefined) {
    if (f.type === 'media') return [];
    if (f.type === 'component') return f.options?.repeatable ? [] : null;
    if (f.type === 'json') return null;
    if (f.type === 'richtext') return { type: 'doc', content: [] };
    if (f.type === 'blocks') return [];
    return null;
  }
  switch (f.type) {
    case 'number':
      return Number(value);
    case 'boolean':
      return value === 1 || value === true || value === '1' || value === 'true';
    case 'media':
      return parseJson(value, []);
    case 'json':
      return parseJson(value, null);
    case 'component':
      return parseJson(value, f.options?.repeatable ? [] : null);
    case 'richtext':
      return parseJson(value, { type: 'doc', content: [] });
    case 'blocks':
      return parseJson(value, []);
    default:
      return value;
  }
}

export function serializeRecord(
  ct: LoadedContentType,
  row: Record<string, unknown>,
  stripPrivate: boolean,
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: row.id,
    documentId: row.document_id ?? String(row.id),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
  if (ct.options.publish && 'published_at' in row) out.publishedAt = toIso(row.published_at);
  if (ct.options.softDelete && 'deleted_at' in row) out.deletedAt = toIso(row.deleted_at);
  for (const f of ct.fields) {
    if (f.type === 'password') continue;
    if (stripPrivate && f.options?.private) continue;
    const rt = f.options?.relationType;
    if (f.type === 'relation') {
      if (rt === 'manyToOne' || rt === 'oneToOne') {
        out[f.name] = row[f.name] == null ? null : Number(row[f.name]);
      }
      continue; // oneToMany / manyToMany 走 populate
    }
    out[f.name] = serializeScalar(f, row[f.name]);
  }
  return out;
}

function mediaToStrapi(f: Record<string, unknown>): Record<string, unknown> {
  return {
    id: f.id,
    documentId: f.document_id ?? String(f.id),
    name: f.name,
    url: f.url,
    mime: f.mime,
    width: f.width,
    height: f.height,
    size: Number(f.size || 0),
    formats: f.thumb_url
      ? { thumbnail: { url: f.thumb_url, width: null, height: null } }
      : null,
  };
}

/** 批量 populate（含媒体 Strapi 格式），提升性能 */
export async function populateRecords(
  ct: LoadedContentType,
  records: Record<string, unknown>[],
  ctx: Pick<Ctx, 'populate' | 'stripPrivate' | 'withDeleted'>,
): Promise<Record<string, unknown>[]> {
  const k = db();
  const populate = ctx.populate;
  const want = (name: string) => populate.includes('*') || populate.includes(name);
  if (!records.length) return records;

  const out = records.map((r) => ({ ...r }));

  // 媒体字段 → Strapi 结构
  for (const f of ct.fields) {
    if (f.type !== 'media' || !want(f.name)) continue;
    const ids = new Set<number>();
    for (const r of out) {
      const arr = Array.isArray(r[f.name]) ? (r[f.name] as number[]) : [];
      for (const id of arr) if (id != null) ids.add(Number(id));
    }
    if (!ids.size) continue;
    const files = await k('media_files').whereIn('id', [...ids]);
    const map = new Map(files.map((m) => [m.id, mediaToStrapi(m)]));
    for (const r of out) {
      const arr = Array.isArray(r[f.name]) ? (r[f.name] as number[]) : [];
      r[f.name] = arr.map((id) => map.get(id)).filter(Boolean);
    }
  }

  // 关系字段
  for (const f of ct.fields) {
    if (f.type !== 'relation' || !want(f.name)) continue;
    const target = f.options?.target ? registry.get(f.options.target) : undefined;
    if (!target || !target.tableName) continue;
    const rt = f.options?.relationType;

    if (rt === 'manyToOne' || rt === 'oneToOne') {
      const ids = [...new Set(out.map((r) => (r[f.name] == null ? 0 : Number(r[f.name]))).filter((x) => x > 0))];
      if (!ids.length) continue;
      const rows = await k(target.tableName).whereIn('id', ids).whereNull('deleted_at');
      const map = new Map(rows.map((r) => [r.id, serializeRecord(target, r, ctx.stripPrivate)]));
      for (const r of out) {
        if (r[f.name] != null) r[f.name] = map.get(Number(r[f.name])) ?? null;
      }
    } else if (rt === 'oneToMany') {
      const inv = f.options?.inversedBy;
      if (!inv) continue;
      const srcIds = out.map((r) => Number(r.id));
      const rows = await k(target.tableName).whereIn(inv, srcIds).whereNull('deleted_at').orderBy('id', 'asc');
      const groups = new Map<number, Record<string, unknown>[]>();
      for (const row of rows) {
        const key = Number(row[inv]);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(serializeRecord(target, row, ctx.stripPrivate));
      }
      for (const r of out) r[f.name] = groups.get(Number(r.id)) ?? [];
    } else if (rt === 'manyToMany') {
      const jt = joinTableName(ct.tableName!, f.name);
      const srcIds = out.map((r) => Number(r.id));
      const links = await k(jt).whereIn('a_id', srcIds).orderBy('sort_order', 'asc');
      if (!links.length) {
        for (const r of out) r[f.name] = [];
        continue;
      }
      const bIds = [...new Set(links.map((l) => l.b_id))];
      const rows = await k(target.tableName).whereIn('id', bIds).whereNull('deleted_at');
      const rowMap = new Map(rows.map((r) => [r.id, serializeRecord(target, r, ctx.stripPrivate)]));
      const groups = new Map<number, Record<string, unknown>[]>();
      for (const l of links) {
        if (!groups.has(l.a_id)) groups.set(l.a_id, []);
        const ser = rowMap.get(l.b_id);
        if (ser) groups.get(l.a_id)!.push(ser);
      }
      for (const r of out) r[f.name] = groups.get(Number(r.id)) ?? [];
    }
  }

  return out;
}

// ============ 查询解析 ============

const VALID_COL = /^[A-Za-z][A-Za-z0-9_]*$/;

/** 内置字段驼峰 -> 列名映射（documentId/publishedAt 等对齐 Strapi 5 查询习惯） */
function colName(name: string): string {
  const map: Record<string, string> = {
    documentId: 'document_id',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    publishedAt: 'published_at',
    deletedAt: 'deleted_at',
  };
  return map[name] ?? name;
}

function applyOperator(q: Knex.QueryBuilder, field: string, op: string, value: unknown): void {
  const col = colName(field);
  const arr = (v: unknown) => (Array.isArray(v) ? v : String(v).split(',').filter((s) => s !== ''));
  switch (op) {
    case '$eq':
      q.where(col, value as never);
      break;
    case '$ne':
      q.whereNot(col, value as never);
      break;
    case '$eqi':
      q.whereRaw('LOWER(??) = ?', [col, String(value).toLowerCase()]);
      break;
    case '$nei':
      q.whereRaw('LOWER(??) <> ?', [col, String(value).toLowerCase()]);
      break;
    case '$contains':
      q.where(col, 'like', `%${value}%`);
      break;
    case '$notContains':
      q.where(col, 'not like', `%${value}%`);
      break;
    case '$containsi':
      q.whereRaw('LOWER(??) LIKE ?', [col, `%${String(value).toLowerCase()}%`]);
      break;
    case '$notContainsi':
      q.whereRaw('LOWER(??) NOT LIKE ?', [col, `%${String(value).toLowerCase()}%`]);
      break;
    case '$startsWith':
      q.where(col, 'like', `${value}%`);
      break;
    case '$endsWith':
      q.where(col, 'like', `%${value}`);
      break;
    case '$startsWithi':
      q.whereRaw('LOWER(??) LIKE ?', [col, `${String(value).toLowerCase()}%`]);
      break;
    case '$endsWithi':
      q.whereRaw('LOWER(??) LIKE ?', [col, `%${String(value).toLowerCase()}`]);
      break;
    case '$gt':
      q.where(col, '>', value as never);
      break;
    case '$gte':
      q.where(col, '>=', value as never);
      break;
    case '$lt':
      q.where(col, '<', value as never);
      break;
    case '$lte':
      q.where(col, '<=', value as never);
      break;
    case '$null':
      if (value === true || value === 'true') q.whereNull(col);
      else q.whereNotNull(col);
      break;
    case '$notNull':
      if (value === true || value === 'true') q.whereNotNull(col);
      else q.whereNull(col);
      break;
    case '$in':
      q.whereIn(col, arr(value) as never[]);
      break;
    case '$nin':
      q.whereNotIn(col, arr(value) as never[]);
      break;
    default:
      q.where(col, value as never);
  }
}

function applyRelationFilter(
  q: Knex.QueryBuilder,
  ct: LoadedContentType,
  field: LoadedField,
  cond: Record<string, unknown>,
  target: LoadedContentType,
): void {
  const rt = field.options?.relationType;
  const srcTable = ct.tableName!;
  if (rt === 'manyToOne' || rt === 'oneToOne') {
    q.whereExists(function (this: Knex.QueryBuilder) {
      this.select(1).from(target.tableName!).whereRaw('??.id = ??.??', [target.tableName, srcTable, field.name]);
      applyFiltersToBuilder(this, cond, target);
    });
  } else if (rt === 'manyToMany') {
    const jt = joinTableName(srcTable, field.name);
    q.whereExists(function (this: Knex.QueryBuilder) {
      this.select(1)
        .from(jt)
        .join(target.tableName!, `${target.tableName}.id`, `${jt}.b_id`)
        .whereRaw('??.a_id = ??.id', [jt, srcTable]);
      applyFiltersToBuilder(this, cond, target);
    });
  } else if (rt === 'oneToMany') {
    const inv = field.options?.inversedBy;
    if (!inv) return;
    q.whereExists(function (this: Knex.QueryBuilder) {
      this.select(1).from(target.tableName!).whereRaw('??.?? = ??.id', [target.tableName, inv, srcTable]);
      applyFiltersToBuilder(this, cond, target);
    });
  }
}

export function applyFiltersToBuilder(
  q: Knex.QueryBuilder,
  filters: Record<string, unknown>,
  ct: LoadedContentType,
): void {
  if (!filters || typeof filters !== 'object') return;
  for (const [key, cond] of Object.entries(filters)) {
    if (key === '$or' || key === '$and') {
      if (!Array.isArray(cond)) continue;
      if (key === '$or') {
        q.where(function (this: Knex.QueryBuilder) {
          cond.forEach((group: unknown, i: number) => {
            if (i === 0) applyFiltersToBuilder(this, group as Record<string, unknown>, ct);
            else this.orWhere((g: Knex.QueryBuilder) => applyFiltersToBuilder(g, group as Record<string, unknown>, ct));
          });
        });
      } else {
        q.where((g: Knex.QueryBuilder) => {
          for (const group of cond) applyFiltersToBuilder(g, group as Record<string, unknown>, ct);
        });
      }
      continue;
    }
    if (cond !== null && typeof cond === 'object' && !Array.isArray(cond)) {
      const keys = Object.keys(cond as object);
      const isOperator = keys.every((k) => k.startsWith('$'));
      if (isOperator) {
        for (const [op, value] of Object.entries(cond as object)) applyOperator(q, key, op, value);
      } else {
        const field = ct.fields.find((f) => f.name === key);
        if (field && field.type === 'relation') {
          const target = field.options?.target ? registry.get(field.options.target) : undefined;
          if (target?.tableName) applyRelationFilter(q, ct, field, cond as Record<string, unknown>, target);
        }
      }
    } else {
      applyOperator(q, key, '$eq', cond);
    }
  }
}

function parseSort(sort: unknown, ct: LoadedContentType): [string, string][] {
  if (!sort) return [['created_at', 'desc']];
  const allowed = new Set(['id', 'document_id', 'created_at', 'updated_at', ...ct.fields.map((f) => f.name)]);
  return String(sort)
    .split(',')
    .map((p) => {
      const [field, dir] = p.split(':');
      const col = field === 'publishedAt' ? 'published_at' : field === 'documentId' ? 'document_id' : field;
      if (!allowed.has(col)) return null;
      return [col, dir === 'asc' ? 'asc' : 'desc'] as [string, string];
    })
    .filter(Boolean) as [string, string][];
}

export function parsePopulate(populate: unknown): string[] {
  if (!populate) return [];
  if (populate === '*' || populate === true) return ['*'];
  return String(populate)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// ============ 写入校验 ============

function slugify(input: string): string {
  const s = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || randomString(8).toLowerCase();
}

async function generateUid(
  ct: LoadedContentType,
  f: LoadedField,
  input: Record<string, unknown>,
  current: Record<string, unknown> | null,
): Promise<string> {
  const source = f.options?.targetField ? input[f.options.targetField] : undefined;
  const base = slugify(source != null ? String(source) : '');
  let candidate = base;
  let i = 1;
  const k = db();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const q = k(ct.tableName!).where({ [f.name]: candidate });
    if (current) q.whereNot('id', current.id as number);
    const exists = await q.first();
    if (!exists) return candidate;
    candidate = `${base}-${i++}`;
  }
}

async function validateField(f: LoadedField, value: unknown): Promise<unknown> {
  const o = f.options || {};
  const empty = value === null || value === undefined || value === '';
  if (empty) {
    if (o.required) throw badRequest(`字段「${f.label}」为必填项`);
    return null;
  }

  switch (f.type) {
    case 'email':
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
        throw badRequest(`字段「${f.label}」不是有效的邮箱`);
      }
      break;
    case 'text':
    case 'textarea':
    case 'uid':
    case 'password':
      if (o.maxLength && String(value).length > o.maxLength) {
        throw badRequest(`字段「${f.label}」长度不能超过 ${o.maxLength}`);
      }
      break;
    case 'number': {
      const n = Number(value);
      if (Number.isNaN(n)) throw badRequest(`字段「${f.label}」必须是数字`);
      if (o.min != null && n < o.min) throw badRequest(`字段「${f.label}」不能小于 ${o.min}`);
      if (o.max != null && n > o.max) throw badRequest(`字段「${f.label}」不能大于 ${o.max}`);
      break;
    }
    case 'enum':
      if (o.enum && !o.enum.includes(String(value))) {
        throw badRequest(`字段「${f.label}」的取值不合法`);
      }
      break;
    case 'relation': {
      const rt = o.relationType;
      if (rt === 'manyToOne' || rt === 'oneToOne') {
        const id = value == null ? null : Number((value as { id?: number }).id ?? value);
        if (id != null) {
          const target = o.target ? registry.get(o.target) : undefined;
          if (!target || !target.tableName) throw badRequest(`字段「${f.label}」的目标类型不存在`);
          const exists = await db()(target.tableName).where({ id }).whereNull('deleted_at').first();
          if (!exists) throw badRequest(`字段「${f.label}」关联的记录不存在`);
        }
      }
      break;
    }
    default:
      break;
  }
  return value;
}

interface WritableData {
  values: Record<string, unknown>;
  m2m: { field: LoadedField; ids: number[] }[];
}

async function buildWritableData(
  ct: LoadedContentType,
  input: Record<string, unknown>,
  opts: { isUpdate: boolean; current: Record<string, unknown> | null },
): Promise<WritableData> {
  const values: Record<string, unknown> = {};
  const m2m: { field: LoadedField; ids: number[] }[] = [];

  for (const f of ct.fields) {
    const o = f.options || {};
    if (f.type === 'relation' && o.relationType === 'oneToMany') continue;

    if (f.type === 'relation' && o.relationType === 'manyToMany') {
      const raw = input[f.name];
      const ids = (Array.isArray(raw) ? raw : raw == null ? [] : [raw])
        .map((x) => Number((x as { id?: number }).id ?? x))
        .filter((n) => !Number.isNaN(n));
      m2m.push({ field: f, ids });
      continue;
    }

    let value = input[f.name];

    if (f.type === 'uid' && (value == null || value === '')) {
      value = await generateUid(ct, f, input, opts.current);
    }

    if (f.type === 'password' && opts.isUpdate && (value == null || value === '')) {
      continue; // 更新时密码留空 = 不修改
    }

    value = await validateField(f, value);

    if (f.type === 'password' && value != null && value !== '') {
      values[f.name] = await hashPassword(String(value));
      continue;
    }
    if (f.type === 'media') {
      const ids = (Array.isArray(value) ? value : value == null ? [] : [value])
        .map((x) => Number((x as { id?: number }).id ?? x))
        .filter((n) => !Number.isNaN(n));
      values[f.name] = toJson(ids);
      continue;
    }
    if (f.type === 'json' || f.type === 'component') {
      values[f.name] = toJson(value == null ? (o.repeatable ? [] : null) : value);
      continue;
    }
    if (f.type === 'richtext') {
      values[f.name] = typeof value === 'string' ? value : toJson(value ?? { type: 'doc', content: [] });
      continue;
    }
    if (f.type === 'blocks') {
      values[f.name] = typeof value === 'string' ? value : toJson(Array.isArray(value) ? value : []);
      continue;
    }
    if (f.type === 'relation' && (o.relationType === 'manyToOne' || o.relationType === 'oneToOne')) {
      const id = value == null ? null : Number((value as { id?: number }).id ?? value);
      values[f.name] = id;
      continue;
    }
    if (f.type === 'number') {
      values[f.name] = value == null ? null : Number(value);
      continue;
    }
    if (f.type === 'boolean') {
      values[f.name] = value === true || value === 1 || value === '1' || value === 'true';
      continue;
    }
    values[f.name] = value == null ? null : value;
  }

  // 唯一性校验
  for (const f of ct.fields) {
    if (!f.options?.unique) continue;
    const v = values[f.name];
    if (v == null || v === '') continue;
    const q = db()(ct.tableName!).where({ [f.name]: v });
    if (opts.current) q.whereNot('id', opts.current.id as number);
    const dup = await q.first();
    if (dup) throw conflict(`字段「${f.label}」的值「${String(v)}」已存在`);
  }

  return { values, m2m };
}

async function writeManyToMany(
  ct: LoadedContentType,
  id: number,
  field: LoadedField,
  ids: number[],
): Promise<void> {
  const k = db();
  const jt = joinTableName(ct.tableName!, field.name);
  await k(jt).where({ a_id: id }).del();
  for (let i = 0; i < ids.length; i++) {
    await k(jt).insert({ a_id: id, b_id: ids[i], sort_order: i });
  }
}

// ============ 基础查询构建 ============

function baseQuery(ct: LoadedContentType, ctx: Pick<Ctx, 'withDeleted' | 'isAdmin'>): Knex.QueryBuilder {
  let q: Knex.QueryBuilder = db()(ct.tableName!);
  if (ctx.isAdmin) {
    if (ct.options.softDelete && !ctx.withDeleted) q = q.whereNull('deleted_at');
  } else {
    if (ct.options.publish) q = q.whereNotNull('published_at');
    if (ct.options.softDelete) q = q.whereNull('deleted_at');
  }
  return q;
}

function buildListQuery(
  ct: LoadedContentType,
  query: Record<string, unknown>,
  ctx: Pick<Ctx, 'withDeleted' | 'isAdmin'>,
): { q: Knex.QueryBuilder; page: number; pageSize: number } {
  let q = baseQuery(ct, ctx);
  applyFiltersToBuilder(q, (query.filters as Record<string, unknown>) || {}, ct);
  for (const [field, dir] of parseSort(query.sort, ct)) q = q.orderBy(field, dir);
  const page = Math.max(1, parseInt(String((query.pagination as Record<string, string>)?.page || '1'), 10));
  const pageSize = Math.min(100, Math.max(1, parseInt(String((query.pagination as Record<string, string>)?.pageSize || '25'), 10)));
  q = q.offset((page - 1) * pageSize).limit(pageSize);
  return { q, page, pageSize };
}

async function findRow(ct: LoadedContentType, idOrDocId: string, ctx: Pick<Ctx, 'withDeleted' | 'isAdmin'>): Promise<Record<string, unknown> | null> {
  let q = baseQuery(ct, ctx);
  const numeric = /^\d+$/.test(idOrDocId);
  q = numeric ? q.where({ id: Number(idOrDocId) }) : q.where({ document_id: idOrDocId });
  return q.first();
}

// ============ 对外操作 ============

export async function listRecords(
  ct: LoadedContentType,
  query: Record<string, unknown>,
  ctx: Ctx,
): Promise<{ data: unknown[]; meta: unknown }> {
  const k = db();
  let countQ: Knex.QueryBuilder = baseQuery(ct, ctx);
  applyFiltersToBuilder(countQ, (query.filters as Record<string, unknown>) || {}, ct);
  const total = Number((await countQ.count('* as c').first())?.c || 0);

  const { q, page, pageSize } = buildListQuery(ct, query, ctx);
  const rows = await q.select('*');
  const serialized = rows.map((r: Record<string, unknown>) => serializeRecord(ct, r, ctx.stripPrivate));
  const data = await populateRecords(ct, serialized, ctx);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return { data, meta: { pagination: { page, pageSize, pageCount, total } } };
}

export async function getRecord(ct: LoadedContentType, idOrDocId: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const row = await findRow(ct, idOrDocId, ctx);
  if (!row) throw notFound('记录不存在');
  const data = await populateRecords(ct, [serializeRecord(ct, row, ctx.stripPrivate)], ctx);
  return data[0];
}

export async function createRecord(
  ct: LoadedContentType,
  input: Record<string, unknown>,
  ctx: Ctx,
): Promise<Record<string, unknown>> {
  const { values, m2m } = await buildWritableData(ct, input, { isUpdate: false, current: null });
  values.document_id = ulid();
  values.created_at = new Date();
  values.updated_at = new Date();
  if (ct.options.publish && values.published_at === undefined) values.published_at = new Date();
  const id = await insertAndGetId(ct.tableName!, values);
  for (const { field, ids } of m2m) await writeManyToMany(ct, id, field, ids);
  await logAudit(ctx, 'create', ct.uid, id, { title: input.title ?? input.Title ?? null });
  const row = await db()(ct.tableName!).where({ id }).first();
  const data = await populateRecords(ct, [serializeRecord(ct, row, ctx.stripPrivate)], ctx);
  return data[0];
}

export async function updateRecord(
  ct: LoadedContentType,
  idOrDocId: string,
  input: Record<string, unknown>,
  ctx: Ctx,
): Promise<Record<string, unknown>> {
  const current = await findRow(ct, idOrDocId, { withDeleted: true, isAdmin: true });
  if (!current) throw notFound('记录不存在');
  const { values, m2m } = await buildWritableData(ct, input, { isUpdate: true, current });
  values.updated_at = new Date();
  await db()(ct.tableName!).where({ id: current.id }).update(values);
  for (const { field, ids } of m2m) await writeManyToMany(ct, Number(current.id), field, ids);
  await logAudit(ctx, 'update', ct.uid, current.id as number, { title: input.title ?? input.Title ?? null });
  const row = await db()(ct.tableName!).where({ id: current.id }).first();
  const data = await populateRecords(ct, [serializeRecord(ct, row, ctx.stripPrivate)], ctx);
  return data[0];
}

export async function deleteRecord(
  ct: LoadedContentType,
  idOrDocId: string,
  ctx: Ctx,
  force = false,
): Promise<void> {
  const current = await findRow(ct, idOrDocId, { withDeleted: true, isAdmin: true });
  if (!current) throw notFound('记录不存在');
  const id = Number(current.id);
  if (ct.options.softDelete && !force) {
    await db()(ct.tableName!).where({ id }).update({ deleted_at: new Date(), updated_at: new Date() });
    await logAudit(ctx, 'soft-delete', ct.uid, id);
  } else {
    for (const f of ct.fields) {
      if (f.type === 'relation' && f.options?.relationType === 'manyToMany') {
        await db()(joinTableName(ct.tableName!, f.name)).where({ a_id: id }).del();
      }
    }
    await db()(ct.tableName!).where({ id }).del();
    await logAudit(ctx, force ? 'force-delete' : 'delete', ct.uid, id);
  }}

export async function restoreRecord(ct: LoadedContentType, idOrDocId: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const row = await findRow(ct, idOrDocId, { withDeleted: true, isAdmin: true });
  if (!row) throw notFound('记录不存在');
  await db()(ct.tableName!).where({ id: row.id }).update({ deleted_at: null, updated_at: new Date() });
  await logAudit(ctx, 'restore', ct.uid, row.id as number);
  const fresh = await db()(ct.tableName!).where({ id: row.id }).first();
  const data = await populateRecords(ct, [serializeRecord(ct, fresh, ctx.stripPrivate)], ctx);
  return data[0];
}

export async function setPublished(
  ct: LoadedContentType,
  idOrDocId: string,
  published: boolean,
  ctx: Ctx,
): Promise<Record<string, unknown>> {
  const row = await findRow(ct, idOrDocId, { withDeleted: true, isAdmin: true });
  if (!row) throw notFound('记录不存在');
  await db()(ct.tableName!)
    .where({ id: row.id })
    .update({ published_at: published ? new Date() : null, updated_at: new Date() });
  await logAudit(ctx, published ? 'publish' : 'unpublish', ct.uid, row.id as number);
  const fresh = await db()(ct.tableName!).where({ id: row.id }).first();
  const data = await populateRecords(ct, [serializeRecord(ct, fresh, ctx.stripPrivate)], ctx);
  return data[0];
}

/** 单一类型是否已存在记录（用于首建要求 create 权限） */
export async function singleExists(ct: LoadedContentType): Promise<boolean> {
  const row = await db()(ct.tableName!).orderBy('id', 'asc').limit(1).first();
  return !!row;
}

export async function getSingle(ct: LoadedContentType, ctx: Ctx): Promise<Record<string, unknown> | null> {
  const row = await baseQuery(ct, ctx).orderBy('id', 'asc').first();
  if (!row) return null;
  const data = await populateRecords(ct, [serializeRecord(ct, row, ctx.stripPrivate)], ctx);
  return data[0];
}

export async function upsertSingle(ct: LoadedContentType, input: Record<string, unknown>, ctx: Ctx): Promise<Record<string, unknown>> {
  const existing = await baseQuery(ct, { isAdmin: true }).orderBy('id', 'asc').first();
  if (existing) return updateRecord(ct, String(existing.id), input, ctx);
  return createRecord(ct, input, ctx);
}
