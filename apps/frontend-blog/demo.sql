/*
 Navicat Premium Data Transfer

 Source Server         : sqlite3
 Source Server Type    : SQLite
 Source Server Version : 3030001
 Source Schema         : main

 Target Server Type    : SQLite
 Target Server Version : 3030001
 File Encoding         : 65001

 Date: 18/08/2026 17:22:12
*/

PRAGMA foreign_keys = false;

-- ----------------------------
-- Table structure for tags
-- ----------------------------
DROP TABLE IF EXISTS "tags";
CREATE TABLE "tags" (
  "id" integer NOT NULL PRIMARY KEY AUTOINCREMENT,
  "document_id" varchar(255),
  "name" varchar(255),
  "created_at" datetime,
  "updated_at" datetime,
  "published_at" datetime,
  "created_by_id" integer,
  "updated_by_id" integer,
  "locale" varchar(255),
  CONSTRAINT "tags_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "tags_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "tags_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "tags_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
);

-- ----------------------------
-- Records of tags
-- ----------------------------
INSERT INTO "tags" VALUES (1, 'aky2ag0bc80vxf1q8fywgdf2', 'Strapi', 1785829134732, 1785829134732, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "tags" VALUES (2, 'aky2ag0bc80vxf1q8fywgdf2', 'Strapi', 1785829134732, 1785829134732, 1785829134739, 1, 1, 'zh-Hans-CN');
INSERT INTO "tags" VALUES (3, 'norksvwg511rg3gsz9f3yevl', 'nginx', 1786347236425, 1786347236425, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "tags" VALUES (4, 'norksvwg511rg3gsz9f3yevl', 'nginx', 1786347236425, 1786347236425, 1786347236472, 1, 1, 'zh-Hans-CN');
INSERT INTO "tags" VALUES (5, 'shi3n3s0i3qnjg9d7cgdyspy', 'english', 1786675368597, 1786675368597, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "tags" VALUES (6, 'shi3n3s0i3qnjg9d7cgdyspy', 'english', 1786675368597, 1786675368597, 1786675368666, 1, 1, 'zh-Hans-CN');

-- ----------------------------
-- Table structure for pages
-- ----------------------------
DROP TABLE IF EXISTS "pages";
CREATE TABLE "pages" (
  "id" integer NOT NULL PRIMARY KEY AUTOINCREMENT,
  "document_id" varchar(255),
  "title" varchar(255),
  "slug" varchar(255),
  "content" json,
  "created_at" datetime,
  "updated_at" datetime,
  "published_at" datetime,
  "created_by_id" integer,
  "updated_by_id" integer,
  "locale" varchar(255),
  CONSTRAINT "pages_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "pages_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "pages_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "pages_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
);

-- ----------------------------
-- Records of pages
-- ----------------------------
INSERT INTO "pages" VALUES (1, 'ymn6735yy7kfbk3prum95bjg', '关于', 'about', '[{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"网站本质是个人分享，分享我的生活碎片和一些踩过的坑。如果在此过程中能够对您有一些帮助，我会感到很开心。"}]}]', 1785900532134, 1785900532134, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "pages" VALUES (2, 'ymn6735yy7kfbk3prum95bjg', '关于', 'about', '[{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"网站本质是个人分享，分享我的生活碎片和一些踩过的坑。如果在此过程中能够对您有一些帮助，我会感到很开心。"}]}]', 1785900532134, 1785900532134, 1785900532140, 1, 1, 'zh-Hans-CN');
INSERT INTO "pages" VALUES (3, 'w74cchegn5j9jr6n7g5jcbgf', '友情连接', 'links', '[{"type":"paragraph","children":[{"text":"https://www.collinsdictionary.com/zh/  ","type":"text"},{"type":"link","url":"https://www.collinsdictionary.com/zh/","children":[{"type":"text","text":"柯林斯在线词典"}]},{"type":"text","text":"\r\nhttps://www.etymonline.com/ "},{"type":"link","url":"https://www.etymonline.com/","children":[{"type":"text","text":"词源词典"}]},{"type":"text","text":"\r\nhttps://www.dicts.cn/ "},{"type":"link","url":"https://www.dicts.cn/","children":[{"type":"text","text":"词根词缀字典(仅供参考)"}]},{"text":"","type":"text"},{"type":"link","url":"https://www.collinsdictionary.com/zh/  柯林斯在线词典\r\nhttps://www.etymonline.com/ 词源词典\r\nhttps://www.dicts.cn/ 词根词缀字典(仅供参考)","children":[{"text":"","type":"text"}]},{"text":"","type":"text"}]}]', 1786347684721, 1786675782109, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "pages" VALUES (7, 'w74cchegn5j9jr6n7g5jcbgf', '友情连接', 'links', '[{"type":"paragraph","children":[{"text":"https://www.collinsdictionary.com/zh/  ","type":"text"},{"type":"link","url":"https://www.collinsdictionary.com/zh/","children":[{"type":"text","text":"柯林斯在线词典"}]},{"type":"text","text":"\r\nhttps://www.etymonline.com/ "},{"type":"link","url":"https://www.etymonline.com/","children":[{"type":"text","text":"词源词典"}]},{"type":"text","text":"\r\nhttps://www.dicts.cn/ "},{"type":"link","url":"https://www.dicts.cn/","children":[{"type":"text","text":"词根词缀字典(仅供参考)"}]},{"text":"","type":"text"},{"type":"link","url":"https://www.collinsdictionary.com/zh/  柯林斯在线词典\r\nhttps://www.etymonline.com/ 词源词典\r\nhttps://www.dicts.cn/ 词根词缀字典(仅供参考)","children":[{"text":"","type":"text"}]},{"text":"","type":"text"}]}]', 1786347684721, 1786675782109, 1786675782144, 1, 1, 'zh-Hans-CN');

-- ----------------------------
-- Table structure for menus
-- ----------------------------
DROP TABLE IF EXISTS "menus";
CREATE TABLE "menus" (
  "id" integer NOT NULL PRIMARY KEY AUTOINCREMENT,
  "document_id" varchar(255),
  "name" varchar(255),
  "href" varchar(255),
  "icon" varchar(255),
  "created_at" datetime,
  "updated_at" datetime,
  "published_at" datetime,
  "created_by_id" integer,
  "updated_by_id" integer,
  "locale" varchar(255),
  "sort" integer,
  CONSTRAINT "menus_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "menus_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "menus_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "menus_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
);

-- ----------------------------
-- Records of menus
-- ----------------------------
INSERT INTO "menus" VALUES (1, 'szc91e7xnzbugvkqak7ltw00', '主页', '/', '🏠', 1785898641442, 1785898641442, NULL, 1, 1, 'zh-Hans-CN', 1);
INSERT INTO "menus" VALUES (2, 'szc91e7xnzbugvkqak7ltw00', '主页', '/', '🏠', 1785898641442, 1785898641442, 1785898641451, 1, 1, 'zh-Hans-CN', 1);
INSERT INTO "menus" VALUES (3, 'zgp8ozj9nyfxs5uzcy309uc1', '文章', '/articles', '📚', 1785898676200, 1785898676200, NULL, 1, 1, 'zh-Hans-CN', 2);
INSERT INTO "menus" VALUES (4, 'zgp8ozj9nyfxs5uzcy309uc1', '文章', '/articles', '📚', 1785898676200, 1785898676200, 1785898676206, 1, 1, 'zh-Hans-CN', 2);
INSERT INTO "menus" VALUES (5, 'hdyaz6g8xkcuo1gumaa4surg', '友链', '/links', '🔗', 1785898705849, 1785898705849, NULL, 1, 1, 'zh-Hans-CN', 3);
INSERT INTO "menus" VALUES (6, 'hdyaz6g8xkcuo1gumaa4surg', '友链', '/links', '🔗', 1785898705849, 1785898705849, 1785898705854, 1, 1, 'zh-Hans-CN', 3);
INSERT INTO "menus" VALUES (7, 'ju0izwmrearcyir49829r6x3', '关于', '/about', '👤', 1785898768805, 1785898768805, NULL, 1, 1, 'zh-Hans-CN', 4);
INSERT INTO "menus" VALUES (8, 'ju0izwmrearcyir49829r6x3', '关于', '/about', '👤', 1785898768805, 1785898768805, 1785898768812, 1, 1, 'zh-Hans-CN', 4);

-- ----------------------------
-- Table structure for categories
-- ----------------------------
DROP TABLE IF EXISTS "categories";
CREATE TABLE "categories" (
  "id" integer NOT NULL PRIMARY KEY AUTOINCREMENT,
  "document_id" varchar(255),
  "name" varchar(255),
  "created_at" datetime,
  "updated_at" datetime,
  "published_at" datetime,
  "created_by_id" integer,
  "updated_by_id" integer,
  "locale" varchar(255),
  CONSTRAINT "categories_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "categories_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "categories_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "categories_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
);

-- ----------------------------
-- Records of categories
-- ----------------------------
INSERT INTO "categories" VALUES (1, 'hxkqw9s1hxplsia15d43wjx5', '生活记录', 1785828790621, 1785977794919, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "categories" VALUES (3, 'ezso49f1qmz249z2nggrlvb1', '软件开发', 1785828886218, 1785977840046, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "categories" VALUES (5, 'vucm9q4xpq7cq1ztuq36hesn', '编程随想', 1785976587406, 1786675264939, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "categories" VALUES (7, 'hxkqw9s1hxplsia15d43wjx5', '生活记录', 1785828790621, 1785977794919, 1785977794934, 1, 1, 'zh-Hans-CN');
INSERT INTO "categories" VALUES (9, 'ezso49f1qmz249z2nggrlvb1', '软件开发', 1785828886218, 1785977840046, 1785977840054, 1, 1, 'zh-Hans-CN');
INSERT INTO "categories" VALUES (10, 'frssrocg5va2i2yppo1bnlmd', '英语学习', 1786675218550, 1786675218550, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "categories" VALUES (11, 'frssrocg5va2i2yppo1bnlmd', '英语学习', 1786675218550, 1786675218550, 1786675218629, 1, 1, 'zh-Hans-CN');
INSERT INTO "categories" VALUES (12, 'vucm9q4xpq7cq1ztuq36hesn', '编程随想', 1785976587406, 1786675264939, 1786675265019, 1, 1, 'zh-Hans-CN');

-- ----------------------------
-- Table structure for articles_tags_lnk
-- ----------------------------
DROP TABLE IF EXISTS "articles_tags_lnk";
CREATE TABLE "articles_tags_lnk" (
  "id" integer NOT NULL PRIMARY KEY AUTOINCREMENT,
  "article_id" integer,
  "tag_id" integer,
  "tag_ord" float,
  "article_ord" float,
  CONSTRAINT "articles_tags_lnk_fk" FOREIGN KEY ("article_id") REFERENCES "articles" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "articles_tags_lnk_ifk" FOREIGN KEY ("tag_id") REFERENCES "tags" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "articles_tags_lnk_fk" FOREIGN KEY ("article_id") REFERENCES "articles" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "articles_tags_lnk_ifk" FOREIGN KEY ("tag_id") REFERENCES "tags" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- ----------------------------
-- Records of articles_tags_lnk
-- ----------------------------
INSERT INTO "articles_tags_lnk" VALUES (1, 7, 1, 0.0, 1.0);
INSERT INTO "articles_tags_lnk" VALUES (2, 8, 2, 0.0, 1.0);
INSERT INTO "articles_tags_lnk" VALUES (3, 10, 1, 0.0, 2.0);
INSERT INTO "articles_tags_lnk" VALUES (4, 11, 2, 0.0, 2.0);
INSERT INTO "articles_tags_lnk" VALUES (5, 12, 3, 0.0, 1.0);
INSERT INTO "articles_tags_lnk" VALUES (8, 15, 4, 1.0, 1.0);
INSERT INTO "articles_tags_lnk" VALUES (9, 24, 5, 0.0, 1.0);
INSERT INTO "articles_tags_lnk" VALUES (11, 26, 5, 0.0, 2.0);
INSERT INTO "articles_tags_lnk" VALUES (13, 28, 6, 0.0, 2.0);
INSERT INTO "articles_tags_lnk" VALUES (14, 29, 6, 1.0, 1.0);

-- ----------------------------
-- Table structure for articles_category_lnk
-- ----------------------------
DROP TABLE IF EXISTS "articles_category_lnk";
CREATE TABLE "articles_category_lnk" (
  "id" integer NOT NULL PRIMARY KEY AUTOINCREMENT,
  "article_id" integer,
  "category_id" integer,
  "article_ord" float,
  CONSTRAINT "articles_category_lnk_fk" FOREIGN KEY ("article_id") REFERENCES "articles" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "articles_category_lnk_ifk" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "articles_category_lnk_fk" FOREIGN KEY ("article_id") REFERENCES "articles" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "articles_category_lnk_ifk" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- ----------------------------
-- Records of articles_category_lnk
-- ----------------------------
INSERT INTO "articles_category_lnk" VALUES (1, 1, 1, 1.0);
INSERT INTO "articles_category_lnk" VALUES (5, 5, 3, 1.0);
INSERT INTO "articles_category_lnk" VALUES (7, 4, 7, 1.0);
INSERT INTO "articles_category_lnk" VALUES (9, 7, 5, 1.0);
INSERT INTO "articles_category_lnk" VALUES (11, 9, 9, 1.0);
INSERT INTO "articles_category_lnk" VALUES (12, 10, 5, 2.0);
INSERT INTO "articles_category_lnk" VALUES (14, 12, 3, 2.0);
INSERT INTO "articles_category_lnk" VALUES (17, 15, 9, 2.0);
INSERT INTO "articles_category_lnk" VALUES (21, 8, 12, 1.0);
INSERT INTO "articles_category_lnk" VALUES (22, 11, 12, 2.0);
INSERT INTO "articles_category_lnk" VALUES (23, 24, 10, 1.0);
INSERT INTO "articles_category_lnk" VALUES (25, 26, 10, 2.0);
INSERT INTO "articles_category_lnk" VALUES (27, 28, 11, 2.0);
INSERT INTO "articles_category_lnk" VALUES (28, 29, 11, 1.0);

-- ----------------------------
-- Table structure for articles
-- ----------------------------
DROP TABLE IF EXISTS "articles";
CREATE TABLE "articles" (
  "id" integer NOT NULL PRIMARY KEY AUTOINCREMENT,
  "document_id" varchar(255),
  "title" varchar(255),
  "content" json,
  "excerpt" text,
  "created_at" datetime,
  "updated_at" datetime,
  "published_at" datetime,
  "created_by_id" integer,
  "updated_by_id" integer,
  "locale" varchar(255),
  CONSTRAINT "articles_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "articles_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "articles_created_by_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT "articles_updated_by_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
);

-- ----------------------------
-- Records of articles
-- ----------------------------
INSERT INTO "articles" VALUES (1, 'ta1fi6297sswbrmsodjviks2', '忙碌充实的一天', '[{"type":"paragraph","children":[{"type":"text","text":"在快节奏的现代生活中，忙碌已不再仅仅是一种状态，而成为了一种生活哲学。有人视忙碌为压力与困扰，然而更多的人却在忙碌中找寻到了生活的充实与意义。这57条经典句子犹如繁星点点，照亮我们如何在纷繁复杂的世界里，通过辛勤努力和积极进取实现内心深处的价值追求，让每一个日夜都充满力量与成就感。"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"以下是8条关于忙碌与充实的经典句子尝试："}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"1. \"忙碌的日子是生命的磨石，磨砺意志，铸就充实。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"2. \"在每一个忙碌的瞬间，我们播种希望，收获成长。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"3. \"忙碌不是生活的负担，而是充盈人生的调色板。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"4. \"不为忙碌所困，而为忙碌所带来的满足感而欣喜。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"5. \"时间在忙碌中流逝，但价值在行动中沉淀。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"6. \"每一刻的专注忙碌，都是对生活热爱的独特诠释。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"7. \"忙碌如琴弦上的音符，奏响的是生活旋律中的高亢和激昂。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"8. \"无需惧怕忙碌，它恰似砥砺前行的航标灯，照亮充实之路。\""}]}]', '在快节奏的现代生活中，忙碌已不再仅仅是一种......', 1785828958770, 1785835049637, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (4, 'ta1fi6297sswbrmsodjviks2', '忙碌充实的一天', '[{"type":"paragraph","children":[{"type":"text","text":"在快节奏的现代生活中，忙碌已不再仅仅是一种状态，而成为了一种生活哲学。有人视忙碌为压力与困扰，然而更多的人却在忙碌中找寻到了生活的充实与意义。这57条经典句子犹如繁星点点，照亮我们如何在纷繁复杂的世界里，通过辛勤努力和积极进取实现内心深处的价值追求，让每一个日夜都充满力量与成就感。"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"以下是8条关于忙碌与充实的经典句子尝试："}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"1. \"忙碌的日子是生命的磨石，磨砺意志，铸就充实。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"2. \"在每一个忙碌的瞬间，我们播种希望，收获成长。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"3. \"忙碌不是生活的负担，而是充盈人生的调色板。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"4. \"不为忙碌所困，而为忙碌所带来的满足感而欣喜。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"5. \"时间在忙碌中流逝，但价值在行动中沉淀。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"6. \"每一刻的专注忙碌，都是对生活热爱的独特诠释。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"7. \"忙碌如琴弦上的音符，奏响的是生活旋律中的高亢和激昂。\""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"8. \"无需惧怕忙碌，它恰似砥砺前行的航标灯，照亮充实之路。\""}]}]', '在快节奏的现代生活中，忙碌已不再仅仅是一种......', 1785828958770, 1785835049637, 1785835049647, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (5, 'eob4sclrbrws5npbju3btg1f', '个人博客开发-我与AI的那些事01', '[{"type":"paragraph","children":[{"type":"text","text":"我想拥有一个自己的博客,我想用strapi作为后端,前端的样式请参考上面的个人博客,然后提出5-10个问题问我,然后我们共同来完成这个个人博客的开发 "}]},{"type":"paragraph","children":[{"type":"text","text":"......................."}]},{"type":"paragraph","children":[{"type":"text","text":"搭建一个以 Strapi 作为 Headless CMS（后台内容管理），搭配现代前端框架（如 Next.js、Nuxt、Astro 或 Vue）的前后端分离博客是一个非常优秀的架构设计方案！"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"这样设计的好处在于："}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"解耦与灵活：完全不需要接触 Go 语言。Strapi 会为你提供极佳的可视化后台（文章撰写、媒体管理、分类标签），前端则可以自由定制出极简、高颜值的 Hugo 式极客风格。"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"极速加载与 SEO：前端可通过静态生成（SSG）或增量渲染（ISR），获得不输于 Hugo 的页面加载速度和搜索引擎友好度。"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"为了帮助我们高效地开启这个项目，并为你量身定制架构设计和代码方案，请回答以下 7 个关键问题："}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"📋 开发需求与架构确定"}]},{"type":"paragraph","children":[{"type":"text","text":"前端框架偏好 (Frontend Framework)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"你更倾向于使用哪种前端技术栈来构建页面？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"选项参考：Next.js (React) / Nuxt (Vue) / Astro（专门针对内容型博客设计，性能极佳）/ Vue 3 + Vite"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"样式与 UI 方案 (Styling)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"前端样式你偏好哪种编写方式？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"选项参考：Tailwind CSS（强烈推荐，快速复刻任何极简风格）、原生 CSS / SCSS、组件库"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"文章撰写与 Markdown 格式 (Editor & Parsing)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"在 Strapi 后台撰写文章时，你习惯使用 Markdown 还是 Strapi 默认的 Blocks 富文本编辑器？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"文章详情页是否需要支持 代码高亮（如 Prism.js / Highlight.js）或 LaTeX 数学公式？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"博客核心功能规划 (Features)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"除了基础的文章列表和正文展示外，你需要包含以下哪些功能？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 分类 (Categories) 与 标签 (Tags)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 全局文章搜索（本地快速搜索 或 Algolia）"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 日间/夜间模式 (Dark / Light Mode) 切换"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 评论系统（如基于 GitHub 的 Giscus / Utterances，或无登录轻量级的 Cusdis）"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] RSS 订阅源与 Sitemap 自动生成"}]},{"type":"paragraph","children":[{"type":"text","text":""}]}]', '我想拥有一个自己的博客,我想用strapi...', 1785891114471, 1785983034164, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (7, 'pdf1w80l37m2l8d0e66t80xr', '编程随想TITLE', '[{"type":"paragraph","children":[{"type":"text","text":"这里是编程随想的内容区域这里是编程随想的内容区域这里是编程随想的内容区域这里是编程随想的内容区域这里是编程随想的内容区域"}]}]', '这里是简单介绍的地方', 1785982909586, 1785982909586, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (8, 'pdf1w80l37m2l8d0e66t80xr', '编程随想TITLE', '[{"type":"paragraph","children":[{"type":"text","text":"这里是编程随想的内容区域这里是编程随想的内容区域这里是编程随想的内容区域这里是编程随想的内容区域这里是编程随想的内容区域"}]}]', '这里是简单介绍的地方', 1785982909586, 1785982909586, 1785982909610, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (9, 'eob4sclrbrws5npbju3btg1f', '个人博客开发-我与AI的那些事01', '[{"type":"paragraph","children":[{"type":"text","text":"我想拥有一个自己的博客,我想用strapi作为后端,前端的样式请参考上面的个人博客,然后提出5-10个问题问我,然后我们共同来完成这个个人博客的开发 "}]},{"type":"paragraph","children":[{"type":"text","text":"......................."}]},{"type":"paragraph","children":[{"type":"text","text":"搭建一个以 Strapi 作为 Headless CMS（后台内容管理），搭配现代前端框架（如 Next.js、Nuxt、Astro 或 Vue）的前后端分离博客是一个非常优秀的架构设计方案！"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"这样设计的好处在于："}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"解耦与灵活：完全不需要接触 Go 语言。Strapi 会为你提供极佳的可视化后台（文章撰写、媒体管理、分类标签），前端则可以自由定制出极简、高颜值的 Hugo 式极客风格。"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"极速加载与 SEO：前端可通过静态生成（SSG）或增量渲染（ISR），获得不输于 Hugo 的页面加载速度和搜索引擎友好度。"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"为了帮助我们高效地开启这个项目，并为你量身定制架构设计和代码方案，请回答以下 7 个关键问题："}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"📋 开发需求与架构确定"}]},{"type":"paragraph","children":[{"type":"text","text":"前端框架偏好 (Frontend Framework)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"你更倾向于使用哪种前端技术栈来构建页面？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"选项参考：Next.js (React) / Nuxt (Vue) / Astro（专门针对内容型博客设计，性能极佳）/ Vue 3 + Vite"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"样式与 UI 方案 (Styling)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"前端样式你偏好哪种编写方式？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"选项参考：Tailwind CSS（强烈推荐，快速复刻任何极简风格）、原生 CSS / SCSS、组件库"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"文章撰写与 Markdown 格式 (Editor & Parsing)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"在 Strapi 后台撰写文章时，你习惯使用 Markdown 还是 Strapi 默认的 Blocks 富文本编辑器？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"文章详情页是否需要支持 代码高亮（如 Prism.js / Highlight.js）或 LaTeX 数学公式？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"博客核心功能规划 (Features)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"除了基础的文章列表和正文展示外，你需要包含以下哪些功能？"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 分类 (Categories) 与 标签 (Tags)"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 全局文章搜索（本地快速搜索 或 Algolia）"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 日间/夜间模式 (Dark / Light Mode) 切换"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] 评论系统（如基于 GitHub 的 Giscus / Utterances，或无登录轻量级的 Cusdis）"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"[ ] RSS 订阅源与 Sitemap 自动生成"}]},{"type":"paragraph","children":[{"type":"text","text":""}]}]', '我想拥有一个自己的博客,我想用strapi...', 1785891114471, 1785983034164, 1785983034177, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (10, 'nor7kb52lmicaulc9a0j4ft3', '配置 Giscus 评论服务步骤', '[{"type":"paragraph","children":[{"type":"text","text":"如果还没有配置过 Giscus，只需 3 分钟即可配置完毕："}]},{"type":"paragraph","children":[{"type":"text","text":"\t1. 准备 Github 仓库："}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 确保你的开源或个人博客代码仓库是 Public（公开） 的。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 在仓库设置（Settings）中，勾选 Discussions 开启讨论功能。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t2. 获取 Giscus 配置参数："}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 打开 giscus.app。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 输入你的 GitHub 仓库地址（例如 username/my-blog）。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 选择讨论分类（通常选 General 或 Announcements）。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t3. 替换代码中的参数："}]},{"type":"paragraph","children":[{"type":"text","text":"将 Giscus 生成的 data-repo、data-repo-id 和 data-category-id 复制并替换到上面代码中的 <script> 对应属性即可。"}]}]', '如果还没有配置过 Giscus，只需 3 分钟即可配置完毕', 1785986011724, 1785986011724, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (11, 'nor7kb52lmicaulc9a0j4ft3', '配置 Giscus 评论服务步骤', '[{"type":"paragraph","children":[{"type":"text","text":"如果还没有配置过 Giscus，只需 3 分钟即可配置完毕："}]},{"type":"paragraph","children":[{"type":"text","text":"\t1. 准备 Github 仓库："}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 确保你的开源或个人博客代码仓库是 Public（公开） 的。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 在仓库设置（Settings）中，勾选 Discussions 开启讨论功能。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t2. 获取 Giscus 配置参数："}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 打开 giscus.app。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 输入你的 GitHub 仓库地址（例如 username/my-blog）。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t○ 选择讨论分类（通常选 General 或 Announcements）。"}]},{"type":"paragraph","children":[{"type":"text","text":"\t3. 替换代码中的参数："}]},{"type":"paragraph","children":[{"type":"text","text":"将 Giscus 生成的 data-repo、data-repo-id 和 data-category-id 复制并替换到上面代码中的 <script> 对应属性即可。"}]}]', '如果还没有配置过 Giscus，只需 3 分钟即可配置完毕', 1785986011724, 1785986011724, 1785986011745, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (12, 'og39f0j733q1h4mdw3qjckzn', '个人博客前后端配置NGINX+PM2', '[{"type":"paragraph","children":[{"type":"text","text":"下面是发布版本的个人博客前后端配置,包括nginx 和 pm2 的详细配置"}]},{"type":"paragraph","children":[{"type":"text","text":"\t   server {"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tlisten       80;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tserver_name  127.0.0.1;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t# 所有未匹配到的请求（即你的前端页面路由）才转给 Astro"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tlocation / {"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_pass http://127.0.0.1:3000;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Host $host;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Real-IP $remote_addr;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-Proto $scheme;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_http_version 1.1;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Upgrade $http_upgrade;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Connection ''upgrade'';"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t}"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t# 所有 Strapi 相关的请求，全部转给后端 1337（按优先级排列）"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tlocation ~ ^/(api|admin|uploads|content-manager|i18n|graphql) {"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tproxy_pass http://127.0.0.1:1337$request_uri;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t# 代理头..."}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Host $host;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Real-IP $remote_addr;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-Proto $scheme;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_http_version 1.1;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Upgrade $http_upgrade;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Connection ''upgrade'';"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t}"}]},{"type":"paragraph","children":[{"type":"text","text":"\t}\n\n........\necosystem.config.js 内容:"}]},{"type":"paragraph","children":[{"type":"text","text":"module.exports = {"}]},{"type":"paragraph","children":[{"type":"text","text":"  apps: ["}]},{"type":"paragraph","children":[{"type":"text","text":"    {"}]},{"type":"paragraph","children":[{"type":"text","text":"      name: ''taboo-frontend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      // 前端打包后的入口文件相对路径"}]},{"type":"paragraph","children":[{"type":"text","text":"      script: ''./taboo-blog-frontend/dist/server/entry.mjs'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      cwd: ''./taboo-blog-frontend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      instances: 1,"}]},{"type":"paragraph","children":[{"type":"text","text":"      autorestart: true,"}]},{"type":"paragraph","children":[{"type":"text","text":"      watch: false,"}]},{"type":"paragraph","children":[{"type":"text","text":"      max_memory_restart: ''1G'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      env: {"}]},{"type":"paragraph","children":[{"type":"text","text":"        NODE_ENV: ''production'',"}]},{"type":"paragraph","children":[{"type":"text","text":"        HOST: ''0.0.0.0'', // 监听所有网卡，确保外网可访问"}]},{"type":"paragraph","children":[{"type":"text","text":"        PORT: 3000      // 前端端口"}]},{"type":"paragraph","children":[{"type":"text","text":"      }"}]},{"type":"paragraph","children":[{"type":"text","text":"    },"}]},{"type":"paragraph","children":[{"type":"text","text":"    {"}]},{"type":"paragraph","children":[{"type":"text","text":"      name: ''taboo-backend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      // Strapi 5 生产模式下的启动入口"}]},{"type":"paragraph","children":[{"type":"text","text":"      script: ''node_modules/@strapi/strapi/bin/strapi.js'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      args: ''start'',      // 传递 start 参数给 strapi 脚本"}]},{"type":"paragraph","children":[{"type":"text","text":"      cwd: ''./taboo-blog-backend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      instances: 1,"}]},{"type":"paragraph","children":[{"type":"text","text":"      autorestart: true,"}]},{"type":"paragraph","children":[{"type":"text","text":"      watch: false,"}]},{"type":"paragraph","children":[{"type":"text","text":"      max_memory_restart: ''1G'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      env: {"}]},{"type":"paragraph","children":[{"type":"text","text":"        NODE_ENV: ''production'',"}]},{"type":"paragraph","children":[{"type":"text","text":"        HOST: ''0.0.0.0'', // 允许外部访问 Strapi API / 后台"}]},{"type":"paragraph","children":[{"type":"text","text":"        PORT: 1337       // Strapi 默认端口（可自行修改）"}]},{"type":"paragraph","children":[{"type":"text","text":"      }"}]},{"type":"paragraph","children":[{"type":"text","text":"    }"}]},{"type":"paragraph","children":[{"type":"text","text":"  ]"}]},{"type":"paragraph","children":[{"type":"text","text":"};\n"}]}]', 'nginx 和 pm2 的详细配置', 1786347264012, 1786347408927, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (15, 'og39f0j733q1h4mdw3qjckzn', '个人博客前后端配置NGINX+PM2', '[{"type":"paragraph","children":[{"type":"text","text":"下面是发布版本的个人博客前后端配置,包括nginx 和 pm2 的详细配置"}]},{"type":"paragraph","children":[{"type":"text","text":"\t   server {"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tlisten       80;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tserver_name  127.0.0.1;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t# 所有未匹配到的请求（即你的前端页面路由）才转给 Astro"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tlocation / {"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_pass http://127.0.0.1:3000;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Host $host;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Real-IP $remote_addr;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-Proto $scheme;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_http_version 1.1;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Upgrade $http_upgrade;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Connection ''upgrade'';"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t}"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t# 所有 Strapi 相关的请求，全部转给后端 1337（按优先级排列）"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tlocation ~ ^/(api|admin|uploads|content-manager|i18n|graphql) {"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\tproxy_pass http://127.0.0.1:1337$request_uri;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t# 代理头..."}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Host $host;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Real-IP $remote_addr;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header X-Forwarded-Proto $scheme;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_http_version 1.1;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Upgrade $http_upgrade;"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t\tproxy_set_header Connection ''upgrade'';"}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t}"}]},{"type":"paragraph","children":[{"type":"text","text":"\t}\n\n........\necosystem.config.js 内容:"}]},{"type":"paragraph","children":[{"type":"text","text":"module.exports = {"}]},{"type":"paragraph","children":[{"type":"text","text":"  apps: ["}]},{"type":"paragraph","children":[{"type":"text","text":"    {"}]},{"type":"paragraph","children":[{"type":"text","text":"      name: ''taboo-frontend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      // 前端打包后的入口文件相对路径"}]},{"type":"paragraph","children":[{"type":"text","text":"      script: ''./taboo-blog-frontend/dist/server/entry.mjs'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      cwd: ''./taboo-blog-frontend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      instances: 1,"}]},{"type":"paragraph","children":[{"type":"text","text":"      autorestart: true,"}]},{"type":"paragraph","children":[{"type":"text","text":"      watch: false,"}]},{"type":"paragraph","children":[{"type":"text","text":"      max_memory_restart: ''1G'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      env: {"}]},{"type":"paragraph","children":[{"type":"text","text":"        NODE_ENV: ''production'',"}]},{"type":"paragraph","children":[{"type":"text","text":"        HOST: ''0.0.0.0'', // 监听所有网卡，确保外网可访问"}]},{"type":"paragraph","children":[{"type":"text","text":"        PORT: 3000      // 前端端口"}]},{"type":"paragraph","children":[{"type":"text","text":"      }"}]},{"type":"paragraph","children":[{"type":"text","text":"    },"}]},{"type":"paragraph","children":[{"type":"text","text":"    {"}]},{"type":"paragraph","children":[{"type":"text","text":"      name: ''taboo-backend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      // Strapi 5 生产模式下的启动入口"}]},{"type":"paragraph","children":[{"type":"text","text":"      script: ''node_modules/@strapi/strapi/bin/strapi.js'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      args: ''start'',      // 传递 start 参数给 strapi 脚本"}]},{"type":"paragraph","children":[{"type":"text","text":"      cwd: ''./taboo-blog-backend'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      instances: 1,"}]},{"type":"paragraph","children":[{"type":"text","text":"      autorestart: true,"}]},{"type":"paragraph","children":[{"type":"text","text":"      watch: false,"}]},{"type":"paragraph","children":[{"type":"text","text":"      max_memory_restart: ''1G'',"}]},{"type":"paragraph","children":[{"type":"text","text":"      env: {"}]},{"type":"paragraph","children":[{"type":"text","text":"        NODE_ENV: ''production'',"}]},{"type":"paragraph","children":[{"type":"text","text":"        HOST: ''0.0.0.0'', // 允许外部访问 Strapi API / 后台"}]},{"type":"paragraph","children":[{"type":"text","text":"        PORT: 1337       // Strapi 默认端口（可自行修改）"}]},{"type":"paragraph","children":[{"type":"text","text":"      }"}]},{"type":"paragraph","children":[{"type":"text","text":"    }"}]},{"type":"paragraph","children":[{"type":"text","text":"  ]"}]},{"type":"paragraph","children":[{"type":"text","text":"};\n"}]}]', 'nginx 和 pm2 的详细配置', 1786347264012, 1786347408927, 1786347409029, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (18, 'xq5hwd57062lrl5zlz528ajw', '半生才识君', '[{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"      我们的缘分，浅淡始于年少时光。小学那几年，我们只是同普通同学，年纪太小，心思单纯，眼里只有玩耍和成长，对你，没有半分多余的悸动，仅仅是认识而已，平平无奇，毫无波澜。真正对你有印象，是在初中。那时的你，是人群里最耀眼的那一个。成绩遥遥领先，安静、自律、沉稳，浑身都是我仰望不及的光芒。年少的我，普通又自卑，看着闪闪发光的你，心里只有敬畏和距离。你太优秀了，优秀到让我从来不敢靠近。我远远看着你伏案读书、静静做题的样子，看着所有人都称赞你的模样，只敢把你放在“遥不可及”的位置。那时候不懂心动，只觉得我们是两个世界的人，我配不上你的耀眼，也从不敢奢望，这样的你，会和我有任何故事。于是整个青春，我们只是认识，仅此而已，隔着一段默默不敢逾越的距离。"}]},{"type":"paragraph","children":[{"type":"text","text":"      时光匆匆，年少落幕，各自奔赴成人的世界。二十岁出头的年纪，是我们人生第一次真正靠近。也是在那个年纪，我终于知道，原来年少那个闪闪发光、我不敢仰望的你，悄悄喜欢了我很多年。得知真相的那一刻，心里是震惊，是慌乱，也是茫然。可二十岁的我们，太年轻了。那时的我，心性未定，懵懂无知，根本不知道自己想要什么样的生活，更不知道自己适合什么样的爱人。我不懂安稳的珍贵，不懂真心的难得，总觉得人生还有很多选择，总以为未来还有无数可能。我看不清自己的内心，也读不懂你藏了多年的深情。于是，在最该抓住的年纪，我犹豫、迟疑、退缩，就这样，亲手错过了你。后来的很多年，我们顺着世俗的轨道，各自成家，各自生活。日子被柴米油盐填满，被生活琐碎碾压，我在岁月里跌跌撞撞，经历磨合，经历委屈，看透了人情冷暖，也尝尽了感情里的疲惫与将就。这一晃，就是二十年。"}]},{"type":"paragraph","children":[{"type":"text","text":"      人到四十，半生风雨归来，褪去了年少的懵懂和轻狂，见过了形形色色的人，经历过不完美的生活与感情，我才慢慢沉淀、慢慢清醒，终于明白，这一生，我真正想要的另一半，到底是什么模样。我想要的，不是轰轰烈烈的新鲜感，不是浮华的表象。是踏实，是沉稳，是品性端正，是骨子里的温柔，是年少就专一的初心，是无论岁月如何变迁，始终真诚待你的人。千帆过尽，回头细数所有遇见，原来我终其一生寻找的标准，从来都是你。是那个初中让我仰望的你，是二十岁默默深情的你，是兜兜转转、从未改变本心的你。年少不敢靠近，青年不懂珍惜，半生漂泊，半生糊涂。以前总觉得是缘分不到，如今才懂，是我自己太晚开窍。我在世俗的烟火里折腾半生，在不合适的人身上消耗时光，走过无数弯路，吃过无数苦，才终于看清：原来最好的人，最早的真心，早在二十岁就出现在我的生命里。只是那时的我，太年轻，不识珍宝。命运很仁慈，在半生之后，又让我们重新遇见。历经岁月洗礼，我们都不再是年少慌张的模样。褪去青涩，历经风雨，我们看懂了生活的真相，也读懂了彼此的真心。这一次，没有自卑的退缩，没有懵懂的犹豫，没有年少的不知所措。我终于认清自己的心意，终于坦然接纳这份迟到了二十年的缘分。年少遥遥相望，青年匆匆错过，中年稳稳相知。人生最大的幸运，不是年少惊艳，而是千帆落尽，我终于懂事，你依然还在。迟到的爱，虽然错过了青春的朝朝暮暮，却刚刚好，适配我们成熟安稳的余生。往后余生，不再迷茫，不再试探。兜兜转转大半生，我终于确定：你，就是我此生最想要的圆满。"}]}]', '人世间最难得的情爱，从不是轰轰烈烈的一见钟情，而是跨越数十年光阴，依旧不变的心灵契合。', 1786356813685, 1786416506604, NULL, 1, 2, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (23, 'xq5hwd57062lrl5zlz528ajw', '半生才识君', '[{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"      我们的缘分，浅淡始于年少时光。小学那几年，我们只是同普通同学，年纪太小，心思单纯，眼里只有玩耍和成长，对你，没有半分多余的悸动，仅仅是认识而已，平平无奇，毫无波澜。真正对你有印象，是在初中。那时的你，是人群里最耀眼的那一个。成绩遥遥领先，安静、自律、沉稳，浑身都是我仰望不及的光芒。年少的我，普通又自卑，看着闪闪发光的你，心里只有敬畏和距离。你太优秀了，优秀到让我从来不敢靠近。我远远看着你伏案读书、静静做题的样子，看着所有人都称赞你的模样，只敢把你放在“遥不可及”的位置。那时候不懂心动，只觉得我们是两个世界的人，我配不上你的耀眼，也从不敢奢望，这样的你，会和我有任何故事。于是整个青春，我们只是认识，仅此而已，隔着一段默默不敢逾越的距离。"}]},{"type":"paragraph","children":[{"type":"text","text":"      时光匆匆，年少落幕，各自奔赴成人的世界。二十岁出头的年纪，是我们人生第一次真正靠近。也是在那个年纪，我终于知道，原来年少那个闪闪发光、我不敢仰望的你，悄悄喜欢了我很多年。得知真相的那一刻，心里是震惊，是慌乱，也是茫然。可二十岁的我们，太年轻了。那时的我，心性未定，懵懂无知，根本不知道自己想要什么样的生活，更不知道自己适合什么样的爱人。我不懂安稳的珍贵，不懂真心的难得，总觉得人生还有很多选择，总以为未来还有无数可能。我看不清自己的内心，也读不懂你藏了多年的深情。于是，在最该抓住的年纪，我犹豫、迟疑、退缩，就这样，亲手错过了你。后来的很多年，我们顺着世俗的轨道，各自成家，各自生活。日子被柴米油盐填满，被生活琐碎碾压，我在岁月里跌跌撞撞，经历磨合，经历委屈，看透了人情冷暖，也尝尽了感情里的疲惫与将就。这一晃，就是二十年。"}]},{"type":"paragraph","children":[{"type":"text","text":"      人到四十，半生风雨归来，褪去了年少的懵懂和轻狂，见过了形形色色的人，经历过不完美的生活与感情，我才慢慢沉淀、慢慢清醒，终于明白，这一生，我真正想要的另一半，到底是什么模样。我想要的，不是轰轰烈烈的新鲜感，不是浮华的表象。是踏实，是沉稳，是品性端正，是骨子里的温柔，是年少就专一的初心，是无论岁月如何变迁，始终真诚待你的人。千帆过尽，回头细数所有遇见，原来我终其一生寻找的标准，从来都是你。是那个初中让我仰望的你，是二十岁默默深情的你，是兜兜转转、从未改变本心的你。年少不敢靠近，青年不懂珍惜，半生漂泊，半生糊涂。以前总觉得是缘分不到，如今才懂，是我自己太晚开窍。我在世俗的烟火里折腾半生，在不合适的人身上消耗时光，走过无数弯路，吃过无数苦，才终于看清：原来最好的人，最早的真心，早在二十岁就出现在我的生命里。只是那时的我，太年轻，不识珍宝。命运很仁慈，在半生之后，又让我们重新遇见。历经岁月洗礼，我们都不再是年少慌张的模样。褪去青涩，历经风雨，我们看懂了生活的真相，也读懂了彼此的真心。这一次，没有自卑的退缩，没有懵懂的犹豫，没有年少的不知所措。我终于认清自己的心意，终于坦然接纳这份迟到了二十年的缘分。年少遥遥相望，青年匆匆错过，中年稳稳相知。人生最大的幸运，不是年少惊艳，而是千帆落尽，我终于懂事，你依然还在。迟到的爱，虽然错过了青春的朝朝暮暮，却刚刚好，适配我们成熟安稳的余生。往后余生，不再迷茫，不再试探。兜兜转转大半生，我终于确定：你，就是我此生最想要的圆满。"}]}]', '人世间最难得的情爱，从不是轰轰烈烈的一见钟情，而是跨越数十年光阴，依旧不变的心灵契合。', 1786356813685, 1786416506604, 1786416506706, 1, 2, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (24, 'sjca3hgxwkq9btdwpwxmolyh', '英语单词记忆记录01', '[{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"-act/ag- 行动        ","bold":true}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tactor action active agent"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"-fact/fect- 做"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tfact factor factory "}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tinfect affect effect perfect"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"-lect/leg- 采集"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tcollect elect select college  "}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"-dict/doct/duct- 说,教\t"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tdictionary doctor production"}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"后缀:  词性","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t名词:-(aeiou)r,-y/ty/ity,-ion,-ent,-ism,-ist,","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t          -age,-ure,-dom,-ness,-ship,-hood","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t动词:-(aeiou)te,-ize/ise,-en,-ify","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t形容词:-(aeiou)ble,-al,-ous,-ive,-ful,-less,-ish,-y","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t副词:-ly,-wise,-ward","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"前缀:  词义","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tin/un/non/dis/mis/anti- 不,非,相反,否定,坏的,反对","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tin/ex/re-  进/出/再次","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\ta/con-  强调,共同","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tpro/pre/per- 向前/在前/完全","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tde/sub- 向下/在下向上","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tunder/over/inter/super- 在下/在上/之间/超过 ","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tpost- 之后","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\ttrans-改变","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tmicro-微小","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"        "},{"type":"text","text":"macro-大","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tmulti-多","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tauto-自动","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tbi-二","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t...","bold":true}]}]', '英语中最常用的词根,前缀和后缀', 1786675569500, 1786929983553, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (26, 'av1jgsm7iewkpjo0ugmac6xh', '英语单词记忆记录02', '[{"type":"paragraph","children":[{"type":"text","text":"pract 练习  practice  practical  practically","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"se- sect/seg 切 second insect intersection sector section segment ","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"ject 抛  Jet subject verb object inject eject reject project ","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"act/ag 行动        actor action active agent"}]},{"type":"paragraph","children":[{"type":"text","text":"fact/fect 做      fact factor factory infect affect effect perfect  "}]},{"type":"paragraph","children":[{"type":"text","text":"lect/leg 采集      collect elect select  college "}]},{"type":"paragraph","children":[{"type":"text","text":"dict/doct/duct 引导(说,教) dictionary doctor production"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"-st-  stand  state  station stable   (system nation country)"}]},{"type":"paragraph","children":[{"type":"text","text":"-sit/sid-  website situation 情况 president chairman"}]},{"type":"paragraph","children":[{"type":"text","text":"-form- inform deform reform perform uniform transformer"}]},{"type":"paragraph","children":[{"type":"text","text":"-press- compress impress  express depress"}]},{"type":"paragraph","children":[{"type":"text","text":"-mov/mot- move remove motion emote remote demote promote"}]},{"type":"paragraph","children":[{"type":"text","text":""}]}]', '常用词根', 1786677166602, 1786929927732, NULL, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (28, 'av1jgsm7iewkpjo0ugmac6xh', '英语单词记忆记录02', '[{"type":"paragraph","children":[{"type":"text","text":"pract 练习  practice  practical  practically","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"se- sect/seg 切 second insect intersection sector section segment ","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"ject 抛  Jet subject verb object inject eject reject project ","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"act/ag 行动        actor action active agent"}]},{"type":"paragraph","children":[{"type":"text","text":"fact/fect 做      fact factor factory infect affect effect perfect  "}]},{"type":"paragraph","children":[{"type":"text","text":"lect/leg 采集      collect elect select  college "}]},{"type":"paragraph","children":[{"type":"text","text":"dict/doct/duct 引导(说,教) dictionary doctor production"}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":""}]},{"type":"paragraph","children":[{"type":"text","text":"-st-  stand  state  station stable   (system nation country)"}]},{"type":"paragraph","children":[{"type":"text","text":"-sit/sid-  website situation 情况 president chairman"}]},{"type":"paragraph","children":[{"type":"text","text":"-form- inform deform reform perform uniform transformer"}]},{"type":"paragraph","children":[{"type":"text","text":"-press- compress impress  express depress"}]},{"type":"paragraph","children":[{"type":"text","text":"-mov/mot- move remove motion emote remote demote promote"}]},{"type":"paragraph","children":[{"type":"text","text":""}]}]', '常用词根', 1786677166602, 1786929927732, 1786929927811, 1, 1, 'zh-Hans-CN');
INSERT INTO "articles" VALUES (29, 'sjca3hgxwkq9btdwpwxmolyh', '英语单词记忆记录01', '[{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"-act/ag- 行动        ","bold":true}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tactor action active agent"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"-fact/fect- 做"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tfact factor factory "}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tinfect affect effect perfect"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"-lect/leg- 采集"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tcollect elect select college  "}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"-dict/doct/duct- 说,教\t"}]},{"type":"paragraph","children":[{"type":"text","bold":true,"text":"\tdictionary doctor production"}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"后缀:  词性","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t名词:-(aeiou)r,-y/ty/ity,-ion,-ent,-ism,-ist,","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t\t          -age,-ure,-dom,-ness,-ship,-hood","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t动词:-(aeiou)te,-ize/ise,-en,-ify","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t形容词:-(aeiou)ble,-al,-ous,-ive,-ful,-less,-ish,-y","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t副词:-ly,-wise,-ward","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"前缀:  词义","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tin/un/non/dis/mis/anti- 不,非,相反,否定,坏的,反对","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tin/ex/re-  进/出/再次","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\ta/con-  强调,共同","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tpro/pre/per- 向前/在前/完全","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tde/sub- 向下/在下向上","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tunder/over/inter/super- 在下/在上/之间/超过 ","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tpost- 之后","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\ttrans-改变","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tmicro-微小","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"        "},{"type":"text","text":"macro-大","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tmulti-多","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tauto-自动","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\tbi-二","bold":true}]},{"type":"paragraph","children":[{"type":"text","text":"\t...","bold":true}]}]', '英语中最常用的词根,前缀和后缀', 1786675569500, 1786929983553, 1786929983617, 1, 1, 'zh-Hans-CN');

-- ----------------------------
-- Auto increment value for tags
-- ----------------------------
UPDATE "sqlite_sequence" SET seq = 6 WHERE name = 'tags';

-- ----------------------------
-- Indexes structure for table tags
-- ----------------------------
CREATE INDEX "tags_created_by_id_fk"
ON "tags" (
  "created_by_id" ASC
);
CREATE INDEX "tags_documents_idx"
ON "tags" (
  "document_id" ASC,
  "locale" ASC,
  "published_at" ASC
);
CREATE INDEX "tags_updated_by_id_fk"
ON "tags" (
  "updated_by_id" ASC
);

-- ----------------------------
-- Auto increment value for pages
-- ----------------------------
UPDATE "sqlite_sequence" SET seq = 7 WHERE name = 'pages';

-- ----------------------------
-- Indexes structure for table pages
-- ----------------------------
CREATE INDEX "pages_created_by_id_fk"
ON "pages" (
  "created_by_id" ASC
);
CREATE INDEX "pages_documents_idx"
ON "pages" (
  "document_id" ASC,
  "locale" ASC,
  "published_at" ASC
);
CREATE INDEX "pages_updated_by_id_fk"
ON "pages" (
  "updated_by_id" ASC
);

-- ----------------------------
-- Auto increment value for menus
-- ----------------------------
UPDATE "sqlite_sequence" SET seq = 10 WHERE name = 'menus';

-- ----------------------------
-- Indexes structure for table menus
-- ----------------------------
CREATE INDEX "menus_created_by_id_fk"
ON "menus" (
  "created_by_id" ASC
);
CREATE INDEX "menus_documents_idx"
ON "menus" (
  "document_id" ASC,
  "locale" ASC,
  "published_at" ASC
);
CREATE INDEX "menus_updated_by_id_fk"
ON "menus" (
  "updated_by_id" ASC
);

-- ----------------------------
-- Auto increment value for categories
-- ----------------------------
UPDATE "sqlite_sequence" SET seq = 12 WHERE name = 'categories';

-- ----------------------------
-- Indexes structure for table categories
-- ----------------------------
CREATE INDEX "categories_created_by_id_fk"
ON "categories" (
  "created_by_id" ASC
);
CREATE INDEX "categories_documents_idx"
ON "categories" (
  "document_id" ASC,
  "locale" ASC,
  "published_at" ASC
);
CREATE INDEX "categories_updated_by_id_fk"
ON "categories" (
  "updated_by_id" ASC
);

-- ----------------------------
-- Auto increment value for articles_tags_lnk
-- ----------------------------
UPDATE "sqlite_sequence" SET seq = 14 WHERE name = 'articles_tags_lnk';

-- ----------------------------
-- Indexes structure for table articles_tags_lnk
-- ----------------------------
CREATE INDEX "articles_tags_lnk_fk"
ON "articles_tags_lnk" (
  "article_id" ASC
);
CREATE INDEX "articles_tags_lnk_ifk"
ON "articles_tags_lnk" (
  "tag_id" ASC
);
CREATE INDEX "articles_tags_lnk_ofk"
ON "articles_tags_lnk" (
  "tag_ord" ASC
);
CREATE INDEX "articles_tags_lnk_oifk"
ON "articles_tags_lnk" (
  "article_ord" ASC
);
CREATE UNIQUE INDEX "articles_tags_lnk_uq"
ON "articles_tags_lnk" (
  "article_id" ASC,
  "tag_id" ASC
);

-- ----------------------------
-- Auto increment value for articles_category_lnk
-- ----------------------------
UPDATE "sqlite_sequence" SET seq = 28 WHERE name = 'articles_category_lnk';

-- ----------------------------
-- Indexes structure for table articles_category_lnk
-- ----------------------------
CREATE INDEX "articles_category_lnk_fk"
ON "articles_category_lnk" (
  "article_id" ASC
);
CREATE INDEX "articles_category_lnk_ifk"
ON "articles_category_lnk" (
  "category_id" ASC
);
CREATE INDEX "articles_category_lnk_oifk"
ON "articles_category_lnk" (
  "article_ord" ASC
);
CREATE UNIQUE INDEX "articles_category_lnk_uq"
ON "articles_category_lnk" (
  "article_id" ASC,
  "category_id" ASC
);

-- ----------------------------
-- Auto increment value for articles
-- ----------------------------
UPDATE "sqlite_sequence" SET seq = 29 WHERE name = 'articles';

-- ----------------------------
-- Indexes structure for table articles
-- ----------------------------
CREATE INDEX "articles_created_by_id_fk"
ON "articles" (
  "created_by_id" ASC
);
CREATE INDEX "articles_documents_idx"
ON "articles" (
  "document_id" ASC,
  "locale" ASC,
  "published_at" ASC
);
CREATE INDEX "articles_updated_by_id_fk"
ON "articles" (
  "updated_by_id" ASC
);

PRAGMA foreign_keys = true;
