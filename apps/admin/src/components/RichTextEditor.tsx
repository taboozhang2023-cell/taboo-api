import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { Bold, Code, Heading1, Heading2, Image as ImageIcon, Italic, Link as LinkIcon, List, ListOrdered, Quote, Undo, Redo } from 'lucide-react';
import { cn } from '../lib/utils';

export default function RichTextEditor({ value, onChange }: { value: unknown; onChange: (v: unknown) => void }) {
  const editor = useEditor({
    extensions: [StarterKit, Image, Link.configure({ openOnClick: false })],
    content: (value as never) || '',
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
  });

  // 外部值变化（记录异步加载完成 / 复用实例切换数据）时同步进编辑器，
  // 防止「打开旧文章编辑器为空 → 一保存就把正文清空」的数据丢失。
  const lastValue = useRef(value);
  useEffect(() => {
    if (!editor || value === lastValue.current) return;
    lastValue.current = value;
    const incoming = typeof value === 'string' ? value : (value ?? { type: 'doc', content: [] });
    try {
      if (typeof incoming !== 'string' && JSON.stringify(editor.getJSON()) === JSON.stringify(incoming)) return;
      editor.commands.setContent(incoming as never, false);
    } catch {
      // 值结构异常时忽略，保持现有内容
    }
  }, [editor, value]);

  if (!editor) {
    return <div className="h-40 rounded-lg border border-slate-300 dark:border-slate-700" />;
  }

  const btn = 'rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800';

  function addImage() {
    const url = window.prompt('请输入图片 URL：');
    if (!url || !editor) return;
    editor.chain().focus().setImage({ src: url }).run();
  }
  function addLink() {
    const url = window.prompt('请输入链接 URL：');
    if (!url || !editor) return;
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 focus-within:ring-2 focus-within:ring-brand-500 dark:border-slate-700">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-800/60">
        <button type="button" className={btn} onClick={() => editor.chain().focus().undo().run()} title="撤销"><Undo className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().redo().run()} title="重做"><Redo className="h-4 w-4" /></button>
        <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-600" />
        <button type="button" className={cn(btn, editor.isActive('bold') && 'bg-slate-200 dark:bg-slate-700')} onClick={() => editor.chain().focus().toggleBold().run()} title="加粗"><Bold className="h-4 w-4" /></button>
        <button type="button" className={cn(btn, editor.isActive('italic') && 'bg-slate-200 dark:bg-slate-700')} onClick={() => editor.chain().focus().toggleItalic().run()} title="斜体"><Italic className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="一级标题"><Heading1 className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="二级标题"><Heading2 className="h-4 w-4" /></button>
        <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-600" />
        <button type="button" className={btn} onClick={() => editor.chain().focus().toggleBulletList().run()} title="无序列表"><List className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="有序列表"><ListOrdered className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="引用"><Quote className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="代码块"><Code className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={addLink} title="链接"><LinkIcon className="h-4 w-4" /></button>
        <button type="button" className={btn} onClick={addImage} title="图片"><ImageIcon className="h-4 w-4" /></button>
      </div>
      <EditorContent editor={editor} className="rich-text-content min-h-[160px] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 [&_.ProseMirror]:outline-none" />
    </div>
  );
}
