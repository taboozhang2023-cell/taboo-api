import { ensureSystemSchema } from './schema';
import { ensureV2Migration } from './migrate-v2';
import { seed } from './seed';
import { registry } from '../registry';
import { seedExampleTypes } from './example-types';
import { seedBlog } from './seed-blog';
import { backfillContentIndexes } from './backfill-indexes';
import { env } from '../config/env';

async function main(): Promise<void> {
  await ensureSystemSchema();
  await seed();
  await ensureV2Migration();
  await registry.load();
  if (env.seedExamples) await seedExampleTypes();
  if (env.seedBlog) await seedBlog();
  await registry.load();
  await backfillContentIndexes();
  // eslint-disable-next-line no-console
  console.log('✅ 数据库迁移与种子数据完成');
  process.exit(0);
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('❌ 迁移失败:', e);
  process.exit(1);
});
