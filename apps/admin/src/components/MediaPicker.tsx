import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { cn, formatBytes } from '../lib/utils';
import { Button, Modal, Spinner } from './ui';

interface MediaFile {
  id: number;
  name: string;
  mime: string;
  size: number;
  url: string;
  thumbUrl?: string | null;
}

export default function MediaPicker({
  open,
  onClose,
  multiple,
  spacePrefix = 'default',
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  multiple?: boolean;
  spacePrefix?: string;
  onSelect: (ids: number[]) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const files = useQuery({ queryKey: ['media-picker', spacePrefix], queryFn: () => apiFetch<{ data: MediaFile[] }>(`/api/admin/media?spacePrefix=${spacePrefix}`).then((r) => r.data), enabled: open });

  function toggle(id: number) {
    if (!multiple) {
      setSelected([id]);
      return;
    }
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function confirm() {
    onSelect(selected);
    setSelected([]);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="从媒体库选择" wide footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={confirm}>确认选择</Button></>}>
      {files.isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {files.data?.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => toggle(f.id)}
              className={cn(
                'group overflow-hidden rounded-lg border text-left transition-colors',
                selected.includes(f.id) ? 'border-brand-500 ring-2 ring-brand-500' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700',
              )}
            >
              {f.mime.startsWith('image/') ? (
                <img src={f.thumbUrl || f.url} alt={f.name} className="h-20 w-full object-cover" />
              ) : (
                <div className="flex h-20 w-full items-center justify-center bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">文件</div>
              )}
              <div className="p-1.5">
                <p className="truncate text-xs text-slate-700 dark:text-slate-200">{f.name}</p>
                <p className="text-[10px] text-slate-400">{formatBytes(f.size)}</p>
              </div>
            </button>
          ))}
          {files.data?.length === 0 && <p className="col-span-full py-10 text-center text-sm text-slate-400">媒体库为空</p>}
        </div>
      )}
    </Modal>
  );
}
