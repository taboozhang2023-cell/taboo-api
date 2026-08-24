// ===== 权限（前后端共用，判断逻辑必须保持一致）=====

export type PermissionAction = 'create' | 'read' | 'update' | 'delete';

export interface Permission {
  action: PermissionAction;
  subject: string;
}

/**
 * 权限判断（与后端 apps/server/src/lib/permissions.ts 同一实现）：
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

export type FieldType =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'blocks'
  | 'number'
  | 'boolean'
  | 'date'
  | 'email'
  | 'password'
  | 'uid'
  | 'enum'
  | 'media'
  | 'relation'
  | 'json'
  | 'component';

export type ContentKind = 'collectionType' | 'singleType' | 'component';

export type RelationType = 'oneToOne' | 'oneToMany' | 'manyToOne' | 'manyToMany';

export interface FieldOptions {
  required?: boolean;
  unique?: boolean;
  private?: boolean;
  default?: unknown;
  maxLength?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  enum?: string[];
  numberFormat?: 'integer' | 'bigint' | 'decimal' | 'float';
  dateType?: 'date' | 'datetime' | 'time';
  mediaMultiple?: boolean;
  mediaAllowedTypes?: string[];
  relationType?: RelationType;
  target?: string;
  inversedBy?: string;
  repeatable?: boolean;
  component?: string;
  targetField?: string;
}

export interface FieldDef {
  id?: number;
  name: string;
  label: string;
  type: FieldType;
  options?: FieldOptions;
  order?: number;
}

export interface ContentTypeOptions {
  /** 启用 publishedAt 发布标记（API 只返回已发布） */
  publish?: boolean;
  /** 启用软删除（deletedAt + 回收站） */
  softDelete?: boolean;
}

export interface ContentTypeDef {
  id?: number;
  uid: string;
  kind: ContentKind;
  name: string;
  singularName: string;
  pluralName: string;
  description?: string;
  tableName?: string | null;
  spaceId?: number | null;
  spacePrefix?: string | null;
  options?: ContentTypeOptions;
  fields: FieldDef[];
  viewConfig?: Record<string, unknown>;
}

export interface SpaceDef {
  id: number;
  name: string;
  prefix: string;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface FieldTypeMeta {
  value: FieldType;
  label: string;
  description: string;
}

export const FIELD_TYPES: FieldTypeMeta[] = [
  { value: 'text', label: '短文本', description: '单行文本' },
  { value: 'textarea', label: '长文本', description: '多行文本' },
  { value: 'richtext', label: '富文本', description: '所见即所得编辑器' },
  { value: 'blocks', label: 'Blocks', description: 'Strapi Blocks 格式（兼容前端渲染）' },
  { value: 'number', label: '数字', description: '整数 / 小数' },
  { value: 'boolean', label: '布尔', description: '开关' },
  { value: 'date', label: '日期', description: '日期 / 时间' },
  { value: 'email', label: '邮箱', description: '带格式校验' },
  { value: 'password', label: '密码', description: '哈希存储，不回传' },
  { value: 'uid', label: 'UID', description: '唯一标识，自动生成' },
  { value: 'enum', label: '枚举', description: '预定义选项' },
  { value: 'media', label: '媒体', description: '单个 / 多个媒体' },
  { value: 'relation', label: '关系', description: '关联其他类型' },
  { value: 'json', label: 'JSON', description: '结构化数据' },
  { value: 'component', label: '组件', description: '嵌入可复用组件' },
];

export const FIELD_TYPE_LABELS: Record<FieldType, string> = Object.fromEntries(
  FIELD_TYPES.map((f) => [f.value, f.label]),
) as Record<FieldType, string>;

export const RELATION_TYPES: { value: RelationType; label: string }[] = [
  { value: 'oneToOne', label: '一对一' },
  { value: 'oneToMany', label: '一对多' },
  { value: 'manyToOne', label: '多对一' },
  { value: 'manyToMany', label: '多对多' },
];

export const CONTENT_KINDS: { value: ContentKind; label: string }[] = [
  { value: 'collectionType', label: '集合类型' },
  { value: 'singleType', label: '单一类型' },
  { value: 'component', label: '组件' },
];
