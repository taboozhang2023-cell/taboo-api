import type { LoadedContentType, LoadedField } from '../../registry';
import { registry } from '../../registry';

function exampleFor(f: LoadedField): unknown {
  const o = f.options || {};
  switch (f.type) {
    case 'number':
      return o.enum ? o.enum[0] : 0;
    case 'boolean':
      return true;
    case 'date':
      return o.dateType === 'date' ? '2026-01-01' : '2026-01-01T00:00:00.000Z';
    case 'email':
      return 'user@example.com';
    case 'enum':
      return o.enum?.[0] ?? '';
    case 'media':
      return [];
    case 'json':
      return {};
    case 'component':
      return o.repeatable ? [] : {};
    case 'richtext':
      return { type: 'doc', content: [] };
    case 'blocks':
      return [{ type: 'paragraph', children: [{ type: 'text', text: '示例内容' }] }];
    case 'relation':
      return o.relationType === 'manyToMany' || o.relationType === 'oneToMany' ? [] : null;
    default:
      return `示例${f.label}`;
  }
}

function fieldSchema(f: LoadedField): Record<string, unknown> {
  const o = f.options || {};
  const base: Record<string, unknown> = { description: f.label, example: exampleFor(f) };
  switch (f.type) {
    case 'number':
      base.type = 'number';
      break;
    case 'boolean':
      base.type = 'boolean';
      break;
    case 'media':
      base.type = 'array';
      base.items = { type: 'integer' };
      break;
    case 'json':
    case 'component':
      base.type = 'object';
      base.additionalProperties = true;
      break;
    case 'richtext':
    case 'blocks':
      base.type = 'object';
      break;
    case 'relation': {
      const rt = o.relationType;
      if (rt === 'oneToMany' || rt === 'manyToMany') {
        base.type = 'array';
        base.items = { type: 'integer' };
      } else {
        base.type = 'integer';
        base.nullable = true;
      }
      break;
    }
    case 'date':
      base.type = 'string';
      base.format = o.dateType === 'date' ? 'date' : 'date-time';
      break;
    case 'email':
      base.type = 'string';
      base.format = 'email';
      break;
    default:
      base.type = 'string';
      break;
  }
  if (o.enum) base.enum = o.enum;
  return base;
}

function objectSchema(ct: LoadedContentType): Record<string, unknown> {
  const props: Record<string, unknown> = {
    id: { type: 'integer', example: 1 },
    documentId: { type: 'string', example: '01HZJ2K3WXYZABC1234567890' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  };
  if (ct.options.publish) props.publishedAt = { type: 'string', format: 'date-time', nullable: true };
  if (ct.options.softDelete) props.deletedAt = { type: 'string', format: 'date-time', nullable: true };
  for (const f of ct.fields) {
    if (f.type === 'password') continue;
    if (f.options?.private) continue;
    props[f.name] = fieldSchema(f);
  }
  return { type: 'object', properties: props };
}

function listParameters() {
  return [
    {
      name: 'filters[字段][操作]',
      in: 'query',
      description: '筛选：$eq/$ne/$eqi/$contains/$containsi/$startsWithi/$endsWithi/$in/$gt/$lt/$null；支持 $or/$and 与关系嵌套（如 filters[category][documentId][$eq]）',
      schema: { type: 'object' },
    },
    { name: 'sort', in: 'query', description: '排序，如 publishedAt:desc,title:asc', schema: { type: 'string' } },
    { name: 'pagination[page]', in: 'query', schema: { type: 'integer', default: 1 } },
    { name: 'pagination[pageSize]', in: 'query', schema: { type: 'integer', default: 25 } },
    { name: 'populate', in: 'query', description: '关联/媒体字段，逗号分隔或 *', schema: { type: 'string' } },
    { name: 'withDeleted', in: 'query', description: '仅管理员：包含已软删记录', schema: { type: 'boolean' } },
  ];
}

export function buildOpenApi(spacePrefix?: string): Record<string, unknown> {
  const paths: Record<string, unknown> = {};
  const schemas: Record<string, unknown> = {};

  const spaces = spacePrefix
    ? registry.spaceByPrefix(spacePrefix)
      ? [registry.spaceByPrefix(spacePrefix)!]
      : []
    : registry.spacesList();

  for (const space of spaces) {
    for (const ct of registry.typesInSpace(space.id)) {
      schemas[ct.uid] = objectSchema(ct);
      const ref = { $ref: `#/components/schemas/${ct.uid}` };
      if (ct.kind === 'collectionType') {
        const base = `/api/${space.prefix}/${ct.pluralName}`;
        paths[base] = {
          get: {
            tags: [`${space.name} / ${ct.name}`],
            summary: `获取${ct.name}列表`,
            security: [{ bearerAuth: [] }],
            parameters: listParameters(),
            responses: {
              200: {
                description: '成功',
                content: {
                  'application/json': {
                    schema: { type: 'object', properties: { data: { type: 'array', items: ref }, meta: { type: 'object' } } },
                  },
                },
              },
            },
          },
          post: {
            tags: [`${space.name} / ${ct.name}`],
            summary: `创建${ct.name}`,
            security: [{ bearerAuth: [] }],
            requestBody: { content: { 'application/json': { schema: ref } } },
            responses: { 201: { description: '创建成功', content: { 'application/json': { schema: { type: 'object', properties: { data: ref } } } } } },
          },
        };
        paths[`${base}/{documentId}`] = {
          get: {
            tags: [`${space.name} / ${ct.name}`],
            summary: `获取单个${ct.name}（documentId 或数字 id）`,
            security: [{ bearerAuth: [] }],
            parameters: [
              { name: 'documentId', in: 'path', required: true, schema: { type: 'string' } },
              { name: 'populate', in: 'query', schema: { type: 'string' } },
            ],
            responses: { 200: { description: '成功', content: { 'application/json': { schema: { type: 'object', properties: { data: ref } } } } } },
          },
          put: {
            tags: [`${space.name} / ${ct.name}`],
            summary: `更新${ct.name}`,
            security: [{ bearerAuth: [] }],
            parameters: [{ name: 'documentId', in: 'path', required: true, schema: { type: 'string' } }],
            requestBody: { content: { 'application/json': { schema: ref } } },
            responses: { 200: { description: '成功', content: { 'application/json': { schema: { type: 'object', properties: { data: ref } } } } } },
          },
          delete: {
            tags: [`${space.name} / ${ct.name}`],
            summary: `删除${ct.name}（软删除；?force=true 彻底删除）`,
            security: [{ bearerAuth: [] }],
            parameters: [{ name: 'documentId', in: 'path', required: true, schema: { type: 'string' } }],
            responses: { 200: { description: '成功' } },
          },
        };
        if (ct.options.publish) {
          for (const [act, label] of [
            ['publish', '发布'],
            ['unpublish', '取消发布'],
          ] as const) {
            paths[`${base}/{documentId}/${act}`] = {
              post: {
                tags: [`${space.name} / ${ct.name}`],
                summary: `${label}${ct.name}（仅管理员）`,
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'documentId', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: '成功' } },
              },
            };
          }
        }
        if (ct.options.softDelete) {
          paths[`${base}/{documentId}/restore`] = {
            post: {
              tags: [`${space.name} / ${ct.name}`],
              summary: `恢复已软删${ct.name}（仅管理员）`,
              security: [{ bearerAuth: [] }],
              parameters: [{ name: 'documentId', in: 'path', required: true, schema: { type: 'string' } }],
              responses: { 200: { description: '成功' } },
            },
          };
        }
      } else if (ct.kind === 'singleType') {
        const base = `/api/${space.prefix}/${ct.singularName}`;
        paths[base] = {
          get: {
            tags: [`${space.name} / ${ct.name}`],
            summary: `获取${ct.name}`,
            security: [{ bearerAuth: [] }],
            responses: { 200: { description: '成功', content: { 'application/json': { schema: { type: 'object', properties: { data: ref } } } } } },
          },
          put: {
            tags: [`${space.name} / ${ct.name}`],
            summary: `更新${ct.name}`,
            security: [{ bearerAuth: [] }],
            requestBody: { content: { 'application/json': { schema: ref } } },
            responses: { 200: { description: '成功', content: { 'application/json': { schema: { type: 'object', properties: { data: ref } } } } } },
          },
        };
      }
    }
  }

  const spaceNames = spaces.map((s) => s.name).join('、');
  return {
    openapi: '3.1.0',
    info: {
      title: spacePrefix ? `内容管理 API（空间：${spaceNames}）` : '内容管理 API（全空间）',
      version: '1.0.0',
      description: '由内容构建器自动生成的内容 API（对齐 Strapi 5 的 documentId / publishedAt / filters 约定）。使用 API 令牌（Bearer）鉴权。',
    },
    servers: [{ url: '/' }],
    paths,
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } },
      schemas,
    },
  };
}
