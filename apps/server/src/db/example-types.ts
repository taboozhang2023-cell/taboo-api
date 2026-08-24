import { db } from './knex';
import { registry } from '../registry';
import { createContentType } from '../modules/content-types/service';

/**
 * 首次启动时创建内置示例：文章分类、标签、SEO 组件、站点信息、文章。
 * 依赖顺序：先建目标类型，再建引用它们的类型。
 */
export async function seedExampleTypes(): Promise<void> {
  const k = db();
  const count = await k('content_types').count<{ c: number }>('* as c').first();
  if (Number(count?.c || 0) > 0) return;

  await createContentType({
    name: 'SEO',
    kind: 'component',
    singularName: 'seo',
    fields: [
      { name: 'title', label: '标题', type: 'text', options: { placeholder: 'SEO 标题' } },
      { name: 'description', label: '描述', type: 'textarea', options: { maxLength: 200 } },
      { name: 'keywords', label: '关键词', type: 'text', options: { placeholder: '用逗号分隔' } },
    ],
  });

  await createContentType({
    name: '标签',
    kind: 'collectionType',
    singularName: 'tag',
    pluralName: 'tags',
    fields: [
      { name: 'name', label: '名称', type: 'text', options: { required: true, unique: true } },
      { name: 'slug', label: '别名', type: 'uid', options: { targetField: 'name', required: true, unique: true } },
    ],
  });

  await createContentType({
    name: '文章分类',
    kind: 'collectionType',
    singularName: 'category',
    pluralName: 'categories',
    fields: [
      { name: 'name', label: '名称', type: 'text', options: { required: true, unique: true } },
      { name: 'slug', label: '别名', type: 'uid', options: { targetField: 'name', required: true, unique: true } },
      { name: 'description', label: '描述', type: 'textarea' },
      { name: 'sort', label: '排序', type: 'number', options: { numberFormat: 'integer', default: 0 } },
      {
        name: 'articles',
        label: '文章',
        type: 'relation',
        options: { relationType: 'oneToMany', target: 'default:api::article.article', inversedBy: 'category' },
      },
    ],
  });

  await createContentType({
    name: '站点信息',
    kind: 'singleType',
    singularName: 'site-info',
    fields: [
      { name: 'siteName', label: '站点名称', type: 'text', options: { required: true } },
      { name: 'intro', label: '简介', type: 'textarea' },
      { name: 'logo', label: 'Logo', type: 'media', options: { mediaMultiple: false } },
      { name: 'icp', label: '备案号', type: 'text' },
      { name: 'phone', label: '联系电话', type: 'text' },
      { name: 'banners', label: '首页轮播', type: 'media', options: { mediaMultiple: true } },
      { name: 'seo', label: 'SEO', type: 'component', options: { component: 'component::shared.seo', repeatable: false } },
    ],
  });

  await createContentType({
    name: '文章',
    kind: 'collectionType',
    singularName: 'article',
    pluralName: 'articles',
    fields: [
      { name: 'title', label: '标题', type: 'text', options: { required: true, unique: true } },
      { name: 'slug', label: '别名', type: 'uid', options: { targetField: 'title', required: true, unique: true } },
      { name: 'summary', label: '摘要', type: 'textarea', options: { maxLength: 500 } },
      { name: 'content', label: '正文', type: 'richtext' },
      { name: 'cover', label: '封面', type: 'media', options: { mediaMultiple: false } },
      { name: 'gallery', label: '图集', type: 'media', options: { mediaMultiple: true } },
      {
        name: 'category',
        label: '分类',
        type: 'relation',
        options: { relationType: 'manyToOne', target: 'default:api::category.category', inversedBy: 'articles' },
      },
      {
        name: 'tags',
        label: '标签',
        type: 'relation',
        options: { relationType: 'manyToMany', target: 'default:api::tag.tag', inversedBy: 'articles' },
      },
      { name: 'status', label: '状态', type: 'enum', options: { enum: ['已发布', '草稿'], default: '草稿' } },
      { name: 'views', label: '阅读量', type: 'number', options: { numberFormat: 'integer', default: 0 } },
      { name: 'keywords', label: '关键词', type: 'json', options: { default: [] } },
      { name: 'privateNote', label: '私有备注', type: 'text', options: { private: true } },
      { name: 'seo', label: 'SEO', type: 'component', options: { component: 'component::shared.seo', repeatable: false } },
    ],
  });

  await registry.load();
}
