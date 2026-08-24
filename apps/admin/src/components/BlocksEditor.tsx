import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Bold, Heading1, Heading2, List, Plus, Quote, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

type BlockChild = { type: 'text'; text: string; bold?: boolean };
interface BlockListItem {
  type: 'list-item';
  children: BlockChild[];
}
interface Block {
  type: string;
  level?: number;
  format?: string;
  children: (BlockChild | BlockListItem)[];
}

function emptyBlock(type: string): Block {
  if (type === 'heading') return { type: 'heading', level: 2, children: [{ type: 'text', text: '' }] };
  if (type === 'list') return { type: 'list', format: 'unordered', children: [{ type: 'list-item', children: [{ type: 'text', text: '' }] }] };
  if (type === 'quote') return { type: 'quote', children: [{ type: 'text', text: '' }] };
  if (type === 'code') return { type: 'code', children: [{ type: 'text', text: '' }] };
  return { type: 'paragraph', children: [{ type: 'text', text: '' }] };
}

function textOf(block: Block): string {
  if (block.type === 'list') {
    return (block.children || []).map((li: any) => (li.children || []).map((t: any) => t.text).join('')).join('\n');
  }
  return (block.children || []).map((t: any) => t.text).join('');
}

function setText(block: Block, text: string): Block {
  if (block.type === 'list') {
    const items = text.split('\n').map((t) => ({ type: 'list-item' as const, children: [{ type: 'text' as const, text: t }] }));
    return { ...block, children: items };
  }
  return { ...block, children: [{ type: 'text', text }] };
}

export default function BlocksEditor({ value, onChange }: { value: unknown; onChange: (v: unknown) => void }) {
  const [blocks, setBlocks] = useState<Block[]>(Array.isArray(value) ? (value as Block[]) : []);

  // 外部值变化时同步（记录异步加载/实例复用），与自身输出一致则跳过避免回环
  const lastValue = useRef(value);
  useEffect(() => {
    if (value === lastValue.current) return;
    lastValue.current = value;
    if (!Array.isArray(value)) return;
    try {
      if (JSON.stringify(blocks) !== JSON.stringify(value)) setBlocks(value as Block[]);
    } catch {
      // 结构异常忽略
    }
  }, [value, blocks]);

  function update(next: Block[]) {
    setBlocks(next);
    onChange(next);
  }
  function add(type: string) {
    update([...blocks, emptyBlock(type)]);
  }
  function edit(i: number, text: string) {
    update(blocks.map((b, idx) => (idx === i ? setText(b, text) : b)));
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
  }
  function toggleBold(i: number) {
    update(blocks.map((b, idx) => {
      if (idx !== i || b.type === 'list') return b;
      const child = b.children[0];
      if (!child || child.type !== 'text') return b;
      return { ...b, children: [{ ...child, bold: !child.bold }] };
    }));
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-700 dark:bg-slate-800/60">
        <button type="button" className="rounded p-1.5 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700" onClick={() => add('paragraph')} title="段落"><Plus className="h-4 w-4" />段落</button>
        <button type="button" className="rounded p-1.5 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700" onClick={() => add('heading')} title="标题"><Heading1 className="h-4 w-4" />标题</button>
        <button type="button" className="rounded p-1.5 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700" onClick={() => add('list')} title="列表"><List className="h-4 w-4" />列表</button>
        <button type="button" className="rounded p-1.5 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700" onClick={() => add('quote')} title="引用"><Quote className="h-4 w-4" />引用</button>
        <button type="button" className="rounded p-1.5 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700" onClick={() => add('code')} title="代码"><code className="text-xs font-mono">{"</>"}</code></button>
      </div>

      {blocks.map((b, i) => (
        <div key={i} className="rounded-lg border border-slate-200 p-2 dark:border-slate-700">
          <div className="mb-1 flex items-center gap-0.5">
            <span className="mr-auto text-[10px] font-medium uppercase tracking-wide text-slate-400">{b.type}{b.level ? ` h${b.level}` : ''}</span>
            <button type="button" className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => toggleBold(i)} title="加粗"><Bold className={cn('h-3.5 w-3.5', b.children[0]?.type === 'text' && b.children[0]?.bold && 'text-brand-600')} /></button>
            {b.type === 'heading' && (
              <select className="rounded border border-slate-200 text-xs dark:border-slate-600 dark:bg-slate-800" value={b.level} onChange={(e) => update(blocks.map((x, idx) => (idx === i ? { ...x, level: Number(e.target.value) } : x)))}>
                <option value={1}>H1</option><option value={2}>H2</option><option value={3}>H3</option>
              </select>
            )}
            <button type="button" className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp className="h-3.5 w-3.5" /></button>
            <button type="button" className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => move(i, 1)} disabled={i === blocks.length - 1}><ArrowDown className="h-3.5 w-3.5" /></button>
            <button type="button" className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30" onClick={() => update(blocks.filter((_, idx) => idx !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
          <textarea
            value={textOf(b)}
            onChange={(e) => edit(i, e.target.value)}
            rows={b.type === 'code' ? 4 : 2}
            className={cn('w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100',
              b.type === 'code' && 'font-mono text-xs', b.children[0]?.type === 'text' && b.children[0]?.bold && 'font-bold')}
          />
        </div>
      ))}
      {blocks.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-xs text-slate-400 dark:border-slate-700">点击上方按钮添加内容块（Strapi Blocks 格式）</p>}
    </div>
  );
}
