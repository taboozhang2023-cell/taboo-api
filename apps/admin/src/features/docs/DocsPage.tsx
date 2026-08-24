import { useSpaceStore } from '../../stores/space';

export default function DocsPage() {
  const { spacePrefix } = useSpaceStore();
  return (
    <div className="h-full">
      <div className="mb-2 text-xs text-slate-400">
        当前文档空间：<span className="font-mono text-brand-600">/api/{spacePrefix}</span>（可在右上角切换空间）
      </div>
      <iframe
        src={`/docs?space=${spacePrefix}`}
        title="API 文档"
        className="h-[calc(100%-28px)] w-full rounded-xl border border-slate-200 bg-white dark:border-slate-800"
      />
    </div>
  );
}
