import type { ContentTypeDef, FieldDef, SpaceDef } from '@taboo/shared';
import { db } from './db/knex';
import { parseJson } from './lib/json';

export interface LoadedField extends FieldDef {
  id: number;
}

export interface LoadedContentType extends Omit<ContentTypeDef, 'fields'> {
  id: number;
  fields: LoadedField[];
  tableName: string | null;
  spaceId: number | null;
  spacePrefix: string | null;
  /** 权限 subject：统一为「空间前缀:uid」，保证空间通配符 {prefix}:* 可匹配 */
  subject: string;
  /** uid 已含空间前缀（新类型）或为旧格式 */
  options: { publish: boolean; softDelete: boolean };
}

class SchemaRegistry {
  private types = new Map<string, LoadedContentType>();
  private spaces = new Map<number, SpaceDef>();

  async load(): Promise<void> {
    const k = db();
    const spaceRows = await k('api_spaces').select('*').orderBy('id', 'asc');
    this.spaces.clear();
    for (const s of spaceRows) {
      this.spaces.set(s.id, {
        id: s.id,
        name: s.name,
        prefix: s.prefix,
        description: s.description,
        createdAt: s.created_at,
        updatedAt: s.updated_at,
      });
    }

    const rows = await k('content_types').select('*').orderBy('id', 'asc');
    const allFields = await k('fields').select('*').orderBy('order', 'asc');
    this.types.clear();

    for (const row of rows) {
      const opts = parseJson<{ publish?: boolean; softDelete?: boolean }>(row.options, {});
      const space = row.space_id ? this.spaces.get(row.space_id) : null;
      const fields: LoadedField[] = allFields
        .filter((f) => f.content_type_id === row.id)
        .map((f) => ({
          id: f.id,
          name: f.name,
          label: f.label,
          type: f.type,
          options: parseJson(f.options, {}),
          order: f.order,
        }));
      const subject = space?.prefix
        ? row.uid.startsWith(`${space.prefix}:`)
          ? row.uid
          : `${space.prefix}:${row.uid}`
        : row.uid;
      this.types.set(row.uid, {
        id: row.id,
        uid: row.uid,
        kind: row.kind,
        name: row.name,
        singularName: row.singular_name,
        pluralName: row.plural_name,
        description: row.description,
        tableName: row.table_name,
        spaceId: row.space_id ?? null,
        spacePrefix: space?.prefix ?? null,
        subject,
        options: { publish: opts.publish !== false, softDelete: opts.softDelete !== false },
        viewConfig: parseJson(row.view_config, {}),
        fields,
      });
    }
  }

  get(uid: string): LoadedContentType | undefined {
    return this.types.get(uid);
  }

  all(): LoadedContentType[] {
    return [...this.types.values()];
  }

  collections(): LoadedContentType[] {
    return this.all().filter((t) => t.kind === 'collectionType');
  }

  singles(): LoadedContentType[] {
    return this.all().filter((t) => t.kind === 'singleType');
  }

  components(): LoadedContentType[] {
    return this.all().filter((t) => t.kind === 'component');
  }

  typesInSpace(spaceId: number | null): LoadedContentType[] {
    return this.all().filter((t) => t.spaceId === spaceId);
  }

  spacesList(): SpaceDef[] {
    return [...this.spaces.values()];
  }

  spaceByPrefix(prefix: string): SpaceDef | undefined {
    return [...this.spaces.values()].find((s) => s.prefix === prefix);
  }

  spaceById(id: number): SpaceDef | undefined {
    return this.spaces.get(id);
  }

  byTable(tableName: string): LoadedContentType | undefined {
    return this.all().find((t) => t.tableName === tableName);
  }

  has(uid: string): boolean {
    return this.types.has(uid);
  }

  /** 空间中是否存在同名单数名 */
  hasSingularInSpace(singularName: string, spaceId: number): boolean {
    return this.all().some((t) => t.spaceId === spaceId && t.singularName === singularName);
  }
}

export const registry = new SchemaRegistry();
