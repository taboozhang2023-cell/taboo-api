import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { db } from '../../db/knex';
import { insertAndGetId } from '../../lib/db';
import { env, resolvePath } from '../../config/env';
import { parseJson, toJson } from '../../lib/json';
import { badRequest, notFound } from '../../lib/errors';
import { randomString } from '../../lib/password';
import { registry } from '../../registry';

function serializeFile(f: Record<string, unknown>) {
  return {
    id: f.id,
    name: f.name as string,
    originalName: f.original_name as string,
    mime: f.mime as string,
    extension: f.extension as string,
    size: Number(f.size || 0),
    width: f.width as number | null,
    height: f.height as number | null,
    folderId: f.folder_id as number | null,
    spaceId: f.space_id as number | null,
    url: f.url as string,
    thumbUrl: f.thumb_url as string | null,
    alt: f.alt as string | null,
    caption: f.caption as string | null,
    createdAt: f.created_at,
    updatedAt: f.updated_at,
  };
}

function serializeFolder(f: Record<string, unknown>) {
  return {
    id: f.id,
    name: f.name,
    parentId: f.parent_id,
    path: f.path,
    spaceId: f.space_id,
    createdAt: f.created_at,
  };
}

async function mediaSettings() {
  const row = await db()('settings').where({ key: 'media.library' }).first();
  return parseJson(row?.value, {
    allowedTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf', 'text/*'],
    maxFileSizeMb: env.maxUploadMb,
    generateThumbnails: true,
    thumbnailSize: 400,
  });
}

function mimeMatches(mime: string, pattern: string): boolean {
  if (pattern.endsWith('/*')) return mime.startsWith(pattern.slice(0, -1));
  return mime === pattern;
}

function requireSpace(prefix: string) {
  const space = registry.spaceByPrefix(prefix);
  if (!space) throw badRequest('空间不存在');
  return space;
}

export async function listFolders(spacePrefix: string) {
  const space = requireSpace(spacePrefix);
  return (await db()('media_folders').where({ space_id: space.id }).select('*').orderBy('id', 'asc')).map(serializeFolder);
}

export async function createFolder(name: string, parentId: number | null, spacePrefix: string) {
  if (!name) throw badRequest('文件夹名称必填');
  const space = requireSpace(spacePrefix);
  const k = db();
  let parentPath = '/';
  if (parentId) {
    const parent = await k('media_folders').where({ id: parentId, space_id: space.id }).first();
    if (!parent) throw notFound('父文件夹不存在');
    parentPath = `${parent.path}${parent.id}/`;
  }
  const id = await insertAndGetId('media_folders', { name, parent_id: parentId, path: parentPath, space_id: space.id });
  return serializeFolder(await k('media_folders').where({ id }).first());
}

export async function renameFolder(id: number, name: string, spacePrefix: string) {
  if (!name) throw badRequest('文件夹名称必填');
  const space = requireSpace(spacePrefix);
  const k = db();
  const folder = await k('media_folders').where({ id, space_id: space.id }).first();
  if (!folder) throw notFound('文件夹不存在');
  await k('media_folders').where({ id, space_id: space.id }).update({ name });
  return serializeFolder(await k('media_folders').where({ id }).first());
}

export async function deleteFolder(id: number, spacePrefix: string) {
  const space = requireSpace(spacePrefix);
  const k = db();
  const folder = await k('media_folders').where({ id, space_id: space.id }).first();
  if (!folder) throw notFound('文件夹不存在');
  const child = await k('media_folders').where({ parent_id: id, space_id: space.id }).first();
  if (child) throw badRequest('请先清空该文件夹下的子文件夹');
  const file = await k('media_files').where({ folder_id: id, space_id: space.id }).first();
  if (file) throw badRequest('请先移走或删除该文件夹下的文件');
  await k('media_folders').where({ id, space_id: space.id }).del();
}

export async function listFiles(query: { spacePrefix: string; folderId?: number | null; search?: string; category?: string }) {
  const space = requireSpace(query.spacePrefix);
  const k = db();
  let q = k('media_files').select('*').where({ space_id: space.id });
  if (query.folderId !== undefined && query.folderId !== null) {
    q = q.where({ folder_id: Number(query.folderId) });
  } else if (query.folderId === null) {
    q = q.whereNull('folder_id');
  }
  if (query.search) {
    q = q.where('name', 'like', `%${query.search}%`);
  }
  const rows = await q.orderBy('created_at', 'desc').limit(500);
  let files = rows.map(serializeFile);
  if (query.category && query.category !== 'all') {
    files = files.filter((f) => mimeMatches(f.mime, `${query.category}/*`));
  }
  return files;
}

export async function getFile(id: number, spacePrefix?: string) {
  let q = db()('media_files').where({ id });
  if (spacePrefix) q = q.where({ space_id: requireSpace(spacePrefix).id });
  const f = await q.first();
  if (!f) throw notFound('文件不存在');
  return serializeFile(f);
}

export async function getFilesByIds(ids: number[], spacePrefix?: string) {
  if (!ids.length) return [];
  let q = db()('media_files').whereIn('id', ids);
  if (spacePrefix) q = q.where({ space_id: requireSpace(spacePrefix).id });
  const rows = await q;
  return rows.map(serializeFile);
}

export interface UploadedFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export async function saveUpload(file: UploadedFile, folderId: number | null, spacePrefix: string, userId: number) {
  const space = requireSpace(spacePrefix);
  const settings = await mediaSettings();
  const maxBytes = (settings.maxFileSizeMb || env.maxUploadMb) * 1024 * 1024;
  if (file.size > maxBytes) {
    throw badRequest(`文件大小超过限制（${settings.maxFileSizeMb || env.maxUploadMb} MB）`);
  }
  const allowed: string[] = Array.isArray(settings.allowedTypes) ? settings.allowedTypes : [];
  if (allowed.length && !allowed.some((p) => mimeMatches(file.mimetype, p))) {
    throw badRequest('不支持的文件类型');
  }

  const ext = path.extname(file.originalname).replace('.', '').toLowerCase() || 'bin';
  const isImage = file.mimetype.startsWith('image/');
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const relDir = path.join(space.prefix, year, month);
  const absDir = path.join(resolvePath(env.uploadDir), relDir);
  fs.mkdirSync(absDir, { recursive: true });

  const filename = `${randomString(14)}.${ext}`;
  const absPath = path.join(absDir, filename);
  fs.writeFileSync(absPath, file.buffer);

  let width: number | null = null;
  let height: number | null = null;
  let thumbUrl: string | null = null;

  if (isImage) {
    try {
      const meta = await sharp(file.buffer).metadata();
      width = meta.width || null;
      height = meta.height || null;
    } catch {
      // 忽略尺寸读取失败
    }
    if (settings.generateThumbnails) {
      try {
        const thumbName = `thumb_${filename}`;
        await sharp(file.buffer)
          .resize({ width: settings.thumbnailSize || 400, withoutEnlargement: true })
          .webp()
          .toFile(path.join(absDir, thumbName));
        thumbUrl = `/uploads/${relDir.replace(/\\/g, '/')}/${thumbName}`;
      } catch {
        thumbUrl = null;
      }
    }
  }

  const url = `/uploads/${relDir.replace(/\\/g, '/')}/${filename}`;
  const id = await insertAndGetId('media_files', {
    name: file.originalname.replace(/\.[^.]+$/, ''),
    original_name: file.originalname,
    mime: file.mimetype,
    extension: ext,
    size: file.size,
    width,
    height,
    folder_id: folderId,
    space_id: space.id,
    storage_path: absPath,
    url,
    thumb_url: thumbUrl,
    alt: null,
    caption: null,
    created_by: userId,
  });
  return getFile(id, spacePrefix);
}

export async function updateFile(
  id: number,
  input: { name?: string; alt?: string; caption?: string; folderId?: number | null },
  spacePrefix: string,
) {
  const space = requireSpace(spacePrefix);
  const k = db();
  const f = await k('media_files').where({ id, space_id: space.id }).first();
  if (!f) throw notFound('文件不存在');
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.alt !== undefined) patch.alt = input.alt;
  if (input.caption !== undefined) patch.caption = input.caption;
  if (input.folderId !== undefined) {
    // 目标文件夹必须属于同一空间
    if (input.folderId !== null && !(await k('media_folders').where({ id: Number(input.folderId), space_id: space.id }).first())) {
      throw notFound('目标文件夹不存在或不属于该空间');
    }
    patch.folder_id = input.folderId === null ? null : Number(input.folderId);
  }
  await k('media_files').where({ id, space_id: space.id }).update(patch);
  return getFile(id, spacePrefix);
}

/** 批量移动到文件夹（同空间内） */
export async function batchMove(ids: number[], folderId: number | null, spacePrefix: string) {
  const space = requireSpace(spacePrefix);
  const k = db();
  if (folderId) {
    const folder = await k('media_folders').where({ id: folderId, space_id: space.id }).first();
    if (!folder) throw notFound('目标文件夹不存在或不属于该空间');
  }
  const count = await k('media_files').whereIn('id', ids).where({ space_id: space.id }).update({ folder_id: folderId });
  return { moved: count };
}

export async function deleteFile(id: number, spacePrefix: string) {
  const space = requireSpace(spacePrefix);
  const k = db();
  const f = await k('media_files').where({ id, space_id: space.id }).first();
  if (!f) throw notFound('文件不存在');
  try {
    if (f.storage_path && fs.existsSync(f.storage_path)) fs.unlinkSync(f.storage_path);
    const thumbPath = f.thumb_url
      ? path.join(resolvePath(env.uploadDir), f.thumb_url.replace('/uploads/', ''))
      : null;
    if (thumbPath && fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
  } catch {
    // 文件已不存在时忽略
  }
  await k('media_files').where({ id }).del();
}

export async function mediaConfig() {
  const row = await db()('settings').where({ key: 'media.library' }).first();
  const config = parseJson(row?.value, null);
  return { config, value: row?.value ? toJson(config) : null };
}
