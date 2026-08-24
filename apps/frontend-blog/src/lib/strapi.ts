
// src/lib/strapi.ts

// 可选链兜底：非 Vite 环境（如单测/脚本）下 import.meta.env 为 undefined 也能安全导入
const STRAPI_URL = import.meta.env?.PUBLIC_STRAPI_URL || 'http://localhost:1337';
const STRAPI_BASE = import.meta.env?.PUBLIC_STRAPI_BASE || '/api/blog';
const API_TOKEN = import.meta.env?.API_TOKEN;

interface FetchOptions {
  endpoint: string;
  query?: Record<string, string>;
  wrappedByKey?: string;
  wrappedByList?: boolean;
}

/**
 * 通用 Strapi API 获取函数
 */
export async function fetchApi<T>({
  endpoint,
  query,
  wrappedByKey,
  wrappedByList,
}: FetchOptions): Promise<T> {
  if (endpoint.startsWith('/')) {
    endpoint = endpoint.slice(1);
  }

  const url = new URL(`${STRAPI_URL}${STRAPI_BASE}/${endpoint}`);

  if (query) {
    Object.keys(query).forEach((key) =>
      url.searchParams.append(key, query[key])
    );
  }
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (API_TOKEN) {
    headers['Authorization'] = `Bearer ${API_TOKEN}`;
  }
  
  try {
    const res = await fetch(url.toString(), { headers });
    if (!res.ok) {
      console.error(`Strapi Fetch Error: ${res.status} ${res.statusText}`);
      return null as T;
    }
    let data = await res.json();

    if (wrappedByKey) {
      data = data[wrappedByKey];
    }
    if (wrappedByList) {
      data = data[0];
    }
    return data as T;
  } catch (error) {
    console.error('Strapi Request Failed:', error);
    return null as T;
  }
}

/**
 * 辅助函数：处理 Strapi 返回的图片相对路径，自动拼接完整域名
 */
export function getStrapiMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${STRAPI_URL}${url}`;
}

/**
 * 提炼统一 API：获取侧边栏菜单
 */
export async function getSidebarMenus() {
  const response = await fetchApi<{ data: any[] }>({
    endpoint: 'menus',
    query: { 'populate': '*' },
  });

  const items = response?.data || [];
  if (!items.length) {
    return [
      { name: "主页", href: "/", icon: "🏠" },
      { name: "文章", href: "/articles", icon: "📚" },
    ];
  }

  return items
    .slice()
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .map((it) => ({
      name: it.name ?? it.attributes?.name ?? '',
      href: it.href ?? it.attributes?.href ?? '/',
      icon: it.icon ?? it.attributes?.icon ?? '',
    }));
}

/**
 * 统一文章搜索 API（支持标题与简介模糊检索）
 */
export async function searchArticles(keyword: string) {
  if (!keyword.trim()) return [];

  const query = {
    'populate': '*',
    'sort': 'publishedAt:desc',
    'filters[$or][0][Title][$containsi]': keyword,
    'filters[$or][1][Excerpt][$containsi]': keyword,
  };

  const res = await fetchApi<{ data: any[] }>({
    endpoint: 'articles',
    query,
  });

  return res?.data || [];
}

// src/lib/strapi.ts

export async function getTags() {
  const response = await fetchApi<{ data: any[] }>({
    endpoint: 'tags',
    query: { 
      'sort': 'createdAt:desc',
      'populate': '*' 
    },
  });
  return response?.data || [];
}

// src/lib/strapi.ts

export async function getGlobalSetting() {
  const res = await fetchApi<{ data: any }>({
    endpoint: 'global-setting',
    query: {
      'populate': '*',
    },
  });

  // 单条类型数据 Strapi v5 返回的数据直接在 res.data 中
  return res?.data || null;
}