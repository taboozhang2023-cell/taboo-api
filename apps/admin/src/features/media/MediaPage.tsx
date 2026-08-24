import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Folder, FolderOpen, FolderPlus, Grid3X3, List, Search, Trash2, UploadCloud, Pencil, FolderInput } from 'lucide-react';
import { apiFetch, ApiError, buildQuery } from '../../lib/api';
import { cn, formatBytes, formatDate } from '../../lib/utils';
import { Button, Card, CardContent, CardHeader, EmptyState, Input, Modal, Select, Spinner } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useSpaceStore } from '../../stores/space';

interface MediaFile { id: number; name: string; mime: string; size: number; url: string; thumbUrl?: string | null; createdAt: string; }
interface Folder { id: number; name: string; parentId: number | null; path: string; }

export default function MediaPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const { spacePrefix } = useSpaceStore();
  const [folderId, setFolderId] = useState<number | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [moveIds, setMoveIds] = useState<number[]>([]);
  const [showMove, setShowMove] = useState(false);
  const [moveTarget, setMoveTarget] = useState<string>('root');
  const fileRef = useRef<HTMLInputElement>(null);

  const folders = useQuery({ queryKey: ['media-folders', spacePrefix], queryFn: () => apiFetch<{ data: Folder[] }>(`/api/admin/media/folders?spacePrefix=${spacePrefix}`).then((r) => r.data) });
  const files = useQuery({
    queryKey: ['media-files', spacePrefix, folderId, search],
    queryFn: () => apiFetch<{ data: MediaFile[] }>(`/api/admin/media${buildQuery({ spacePrefix, folderId: folderId === null ? 'null' : folderId, search })}`).then((r) => r.data),
  });

  const currentFolder = folders.data?.find((f) => f.id === folderId);
  const crumbs: Folder[] = [];
  let cursor = currentFolder;
  while (cursor) {
    crumbs.unshift(cursor);
    cursor = folders.data?.find((f) => f.id === cursor!.parentId);
  }
  const childFolders = (folders.data || []).filter((f) => f.parentId === folderId);

  async function upload(filesToUpload: FileList | File[]) {
    setUploading(true);
    let ok = 0;
    for (const file of Array.from(filesToUpload)) {
      const fd = new FormData();
      fd.append('file', file);
      if (folderId) fd.append('folderId', String(folderId));
      try {
        await apiFetch(`/api/admin/media/upload?spacePrefix=${spacePrefix}`, { method: 'POST', body: fd });
        ok++;
      } catch (e) {
        toast.error(e instanceof ApiError ? `${file.name}: ${e.message}` : `${file.name} 上传失败`);
      }
    }
    if (ok) toast.success(`成功上传 ${ok} 个文件`);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
    qc.invalidateQueries({ queryKey: ['media-files'] });
  }

  async function createFolder() {
    const name = window.prompt('文件夹名称：');
    if (!name) return;
    try {
      await apiFetch('/api/admin/media/folders?spacePrefix=' + spacePrefix, { method: 'POST', body: JSON.stringify({ name, parentId: folderId }) });
      qc.invalidateQueries({ queryKey: ['media-folders'] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '创建失败');
    }
  }

  async function batchMove(targetFolderId: number | null) {
    if (!moveIds.length) return;
    try {
      await apiFetch(`/api/admin/media/batch-move?spacePrefix=${spacePrefix}`, { method: 'POST', body: JSON.stringify({ ids: moveIds, folderId: targetFolderId }) });
      toast.success(`已移动 ${moveIds.length} 个文件`);
      setMoveIds([]);
      qc.invalidateQueries({ queryKey: ['media-files'] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '移动失败');
    }
  }

  async function renameFile(f: MediaFile) {
    const name = window.prompt('重命名：', f.name);
    if (!name) return;
    try {
      await apiFetch(`/api/admin/media/${f.id}`, { method: 'PUT', body: JSON.stringify({ name }) });
      qc.invalidateQueries({ queryKey: ['media-files'] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '重命名失败');
    }
  }

  async function deleteFile(f: MediaFile) {
    if (!window.confirm(`确认删除「${f.name}」？`)) return;
    try {
      await apiFetch(`/api/admin/media/${f.id}`, { method: 'DELETE' });
      qc.invalidateQueries({ queryKey: ['media-files'] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '删除失败');
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="媒体库"
          actions={
            <>
              {moveIds.length > 0 && <Button variant="secondary" size="sm" onClick={() => setShowMove(true)}><FolderInput className="h-4 w-4" /> 移动到({moveIds.length})</Button>}
              <Button variant="outline" size="sm" onClick={createFolder}><FolderPlus className="h-4 w-4" /> 新建文件夹</Button>
              <Button size="sm" onClick={() => fileRef.current?.click()} loading={uploading}><UploadCloud className="h-4 w-4" /> 上传</Button>
              <input ref={fileRef} type="file" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
            </>
          }
        />
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* 面包屑 */}
            <div className="flex items-center gap-1 text-sm">
              <button className="text-slate-500 hover:text-brand-600" onClick={() => setFolderId(null)}>全部</button>
              {crumbs.map((c) => (
                <span key={c.id} className="flex items-center gap-1 text-slate-500">
                  <span>/</span>
                  <button className="hover:text-brand-600" onClick={() => setFolderId(c.id)}>{c.name}</button>
                </span>
              ))}
            </div>
            <div className="relative ml-auto">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input className="w-56 pl-8" placeholder="搜索文件" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button className={cn('rounded-md p-1.5', view === 'grid' ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500')} onClick={() => setView('grid')}><Grid3X3 className="h-4 w-4" /></button>
              <button className={cn('rounded-md p-1.5', view === 'list' ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500')} onClick={() => setView('list')}><List className="h-4 w-4" /></button>
            </div>
          </div>

          {/* 文件夹 */}
          {childFolders.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {childFolders.map((f) => (
                <button key={f.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" onClick={() => setFolderId(f.id)}>
                  <Folder className="h-4 w-4 text-amber-500" /> {f.name}
                </button>
              ))}
            </div>
          )}

          {/* 文件 */}
          {files.isLoading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : files.data?.length === 0 ? (
            <EmptyState icon={<FolderOpen className="h-10 w-10" />} title="暂无媒体" description="拖拽文件到此处或点击上传" />
          ) : view === 'grid' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
              {files.data?.map((f) => (
                <div key={f.id} className="group relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={moveIds.includes(f.id)}
                    onChange={(e) => setMoveIds((prev) => (e.target.checked ? [...prev, f.id] : prev.filter((x) => x !== f.id)))}
                    className="absolute left-1.5 top-1.5 z-10 h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                  {f.mime.startsWith('image/') ? (
                    <img src={f.thumbUrl || f.url} alt={f.name} className="h-24 w-full object-cover" loading="lazy" />
                  ) : f.mime.startsWith('video/') ? (
                    <div className="flex h-24 items-center justify-center bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">视频</div>
                  ) : (
                    <div className="flex h-24 items-center justify-center bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">文件</div>
                  )}
                  <div className="p-2">
                    <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">{f.name}</p>
                    <div className="mt-1 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
                      <button className="text-slate-400 hover:text-slate-600" onClick={() => renameFile(f)}><Pencil className="h-3.5 w-3.5" /></button>
                      <button className="text-red-400 hover:text-red-600" onClick={() => deleteFile(f)}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {files.data?.map((f) => (
                <div key={f.id} className="flex items-center gap-3 py-2.5">
                  <input type="checkbox" checked={moveIds.includes(f.id)} onChange={(e) => setMoveIds((prev) => (e.target.checked ? [...prev, f.id] : prev.filter((x) => x !== f.id)))} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                  {f.mime.startsWith('image/') ? (
                    <img src={f.thumbUrl || f.url} alt={f.name} className="h-10 w-10 rounded object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">文件</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-700 dark:text-slate-200">{f.name}</p>
                    <p className="text-xs text-slate-400">{formatBytes(f.size)} · {formatDate(f.createdAt)}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(f.url)}>复制 URL</Button>
                  <button className="rounded p-1.5 text-slate-400 hover:text-slate-600" onClick={() => renameFile(f)}><Pencil className="h-4 w-4" /></button>
                  <button className="rounded p-1.5 text-red-400 hover:text-red-600" onClick={() => deleteFile(f)}><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showMove && (
        <Modal open onClose={() => setShowMove(false)} title="移动到文件夹" footer={<><Button variant="outline" onClick={() => setShowMove(false)}>取消</Button><Button onClick={() => { batchMove(moveTarget === 'root' ? null : Number(moveTarget)); setShowMove(false); }}>移动</Button></>}>
          <Select value={moveTarget} onChange={(e) => setMoveTarget(e.target.value)}>
            <option value="root">根目录</option>
            {(folders.data || []).map((f) => <option key={f.id} value={f.id}>{f.path}{f.name}</option>)}
          </Select>
        </Modal>
      )}
    </div>
  );
}
