import Database from 'better-sqlite3';
const d = new Database('apps/server/data/mig-test.sqlite');
const cols = (d.prepare("pragma table_info(media_folders)").get() as never) && d.prepare("pragma table_info(media_folders)").all().map((c: any) => c.name);
console.log('media_folders columns:', JSON.stringify(cols));
const cnt = d.prepare('select count(*) as c from media_folders').get();
console.log('folder rows:', JSON.stringify(cnt));
d.close();
