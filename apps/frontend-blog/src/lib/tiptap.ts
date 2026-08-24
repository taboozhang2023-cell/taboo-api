// src/lib/tiptap.ts
// TipTap 富文本 JSON（{type:'doc',content:[...]}）→ HTML 渲染器。
// 与后台 RichTextEditor 的能力对齐：段落/标题/列表/引用/代码块/图片/换行，
// 行内 marks：bold / italic / underline / strike / code / link。
// 所有文本与属性均转义，URL 仅放行安全协议，防止存储型 XSS。

import { getStrapiMediaUrl } from './strapi';

function esc(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// 仅允许 http(s)、协议相对、相对路径、锚点与 mailto/tel，拒绝 javascript: 等危险协议
function safeUrl(url?: string | null): string | null {
  if (!url) return null;
  const u = String(url).trim();
  if (!u) return null;
  if (u.startsWith('http://') || u.startsWith('https://') || u.startsWith('//')) return u;
  const lower = u.toLowerCase();
  if (lower.startsWith('mailto:') || lower.startsWith('tel:')) return u;
  if (u.startsWith('/') || u.startsWith('#')) return u;
  return null;
}

interface Mark {
  type: string;
  attrs?: Record<string, unknown>;
}

interface InlineNode {
  type?: string;
  text?: string;
  marks?: Mark[];
}

function renderInline(node: InlineNode): string {
  let html = esc(String(node.text ?? ''));
  for (const m of node.marks || []) {
    switch (m.type) {
      case 'bold':
        html = '<strong>' + html + '</strong>';
        break;
      case 'italic':
        html = '<em>' + html + '</em>';
        break;
      case 'underline':
        html = '<u>' + html + '</u>';
        break;
      case 'strike':
        html = '<s class="line-through opacity-70">' + html + '</s>';
        break;
      case 'code':
        html = '<code class="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono text-sm">' + html + '</code>';
        break;
      case 'link': {
        const href = safeUrl(m.attrs?.href as string | undefined);
        if (href) {
          html =
            '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="text-[var(--accent-color)] underline underline-offset-4 hover:opacity-80 transition-opacity">' +
            html +
            '</a>';
        }
        break;
      }
    }
  }
  return html;
}

function renderNodes(nodes: unknown): string {
  if (!Array.isArray(nodes)) return '';
  return nodes.map(renderNode).join('');
}

function renderNode(node: any): string {
  switch (node?.type) {
    case 'text':
      return renderInline(node);
    case 'hardBreak':
      return '<br />';
    case 'paragraph':
      return '<p class="leading-relaxed text-base my-3">' + renderNodes(node.content) + '</p>';
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level) || 2));
      return '<h' + level + ' class="font-bold mt-6 mb-3 font-mono text-[var(--text-primary)]">' + renderNodes(node.content) + '</h' + level + '>';
    }
    case 'bulletList':
      return '<ul class="list-disc list-inside space-y-1 my-3 pl-2">' + renderNodes(node.content) + '</ul>';
    case 'orderedList':
      return '<ol class="list-decimal list-inside space-y-1 my-3 pl-2">' + renderNodes(node.content) + '</ol>';
    case 'listItem':
      return '<li class="leading-relaxed">' + renderNodes(node.content) + '</li>';
    case 'blockquote':
      return '<blockquote class="my-4 border-l-4 border-[var(--accent-color)] bg-black/5 dark:bg-white/5 p-4 rounded-r-lg italic text-[var(--text-muted)]">' + renderNodes(node.content) + '</blockquote>';
    case 'codeBlock': {
      // codeBlock 的 content 是纯 text 节点（无 marks），保留换行
      const code = (node.content || []).map((n: any) => esc(String(n.text ?? ''))).join('');
      return '<pre class="my-4 p-4 rounded-xl bg-[#1e1e1e] text-gray-100 font-mono text-sm overflow-x-auto border border-gray-800 shadow-inner"><code>' + code + '</code></pre>';
    }
    case 'image': {
      // 相对路径（如 /uploads/...）自动补全后台媒体域名
      const resolved = getStrapiMediaUrl(node.attrs?.src as string | undefined);
      const src = safeUrl(resolved);
      if (!src) return '';
      const alt = esc(String(node.attrs?.alt ?? ''));
      const titleAttr = node.attrs?.title ? ' title="' + esc(String(node.attrs.title)) + '"' : '';
      const caption = node.attrs?.alt
        ? '<figcaption class="text-center text-xs font-mono text-[var(--text-muted)] mt-2">' + alt + '</figcaption>'
        : '';
      return (
        '<figure class="my-6"><img src="' + esc(src) + '"' + titleAttr + ' alt="' + alt + '" loading="lazy" class="w-full h-auto rounded-xl border border-[var(--border-book)] shadow-xs object-cover" />' + caption + '</figure>'
      );
    }
    default:
      return '';
  }
}

/** 判断是否为 TipTap 文档对象 */
export function isTiptapDoc(value: unknown): boolean {
  return !!value && typeof value === 'object' && !Array.isArray(value) && (value as any).type === 'doc';
}

/** 将 TipTap doc 渲染为 HTML；非法输入返回空串 */
export function renderTiptapDoc(doc: unknown): string {
  if (!isTiptapDoc(doc)) return '';
  return renderNodes((doc as any).content);
}
