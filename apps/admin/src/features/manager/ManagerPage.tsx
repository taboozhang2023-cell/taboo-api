import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Columns3, Filter, Pencil, Plus, Rocket, Search, Trash2, Undo2, X } from 'lucide-react';
import type { FieldType } from '@taboo/shared';
import { apiFetch, ApiError } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import { Badge, Button, Card, CardContent, CardHeader, EmptyState, Input, Modal, Select, Spinner } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useSpaceStore } from '../../stores/space';
import { cn } from '../../lib/utils';
import RecordForm from './RecordForm';

interface Field { name: string; label: string; type: FieldType; options?: Record<string, any>; }
interface ContentType {
  uid: string; kind: string; name: string; singularName: string; pluralName: string;
  spacePrefix?: string | null; options?: { publish?: boolean; softDelete?: boolean }; fields: Field[];
}
interface FilterItem { field: string; op: string; value: string; }

const OPS = [
  { value: '$eq', label: '等于' },
  { value: '$ne', label: '不等于' },
  { value: '$contains', label: '包含' },
  { value: '$containsi', label: '包含(忽略大小写)' },
  { value: '$startsWithi', label: '开头为' },
  { value: '$endsWithi', label: '结尾为' },
  { value: '$gt', label: '大于' },
  { value: '$lt', label: '小于' },
  { value: '$in', label: '属于(逗号分隔)' },
  { value: '$null', label: '为空' },
  { value: '$notNull', label: '不为空' },
];

function qs(params: Record<string, string | number | undefined>): string {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

const displayable = (f: Field) => !['password', 'richtext', 'blocks', 'json', 'media', 'component', 'relation'].includes(f.type);

function loadView(uid: string, fields: Field[]): string[] {
  const saved = localStorage.getItem(`taboo_view_${uid}`);
  if (saved) {
    try {
      const arr = JSON.parse(saved) as string[];
      return arr.filter((n) => fields.some((f) => f.name === n));
    } catch { /* ignore */ }
  }
  return fields.filter(displayable).slice(0, 4).map((f) => f.name);
}

function cellText(record: Record<string, any>, field: Field): string {
  const v = record[field.name];
  if (v == null) return '-';
  if (field.type === 'boolean') return v ? '是' : '否';
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export default function ManagerPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const { spacePrefix } = useSpaceStore();
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterItem[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [formRecord, setFormRecord] = useState<Record<string, any> | null | 'new'>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showColumns, setShowColumns] = useState(false);
  const [recycle, setRecycle] = useState(false);
  const [kindFilter, setKindFilter] = useState<'all' | 'collectionType' | 'singleType' | 'component'>('all');

  const types = useQuery({
    queryKey: ['content-types', 'all'],
    queryFn: () => apiFetch<{ data: ContentType[] }>(`/api/admin/content-types?spaceId=${localStorage.getItem('taboo_space_id') || ''}`).then((r) => r.data),
  });
  const allTypes = useMemo(() => types.data || [], [types.data]);
  const collectionTypes = useMemo(() => allTypes.filter((t) => t.kind !== 'component'), [allTypes]);
  const components = useMemo(() => allTypes.filter((t) => t.kind === 'component'), [allTypes]);
  const displayTypes = useMemo(
    () => allTypes.filter((t) => kindFilter === 'all' || t.kind === kindFilter),
    [allTypes, kindFilter],
  );
  const selected = displayTypes.find((t) => t.uid === selectedUid) || null;
  const titleField = selected?.fields.find((f) => ['text', 'uid', 'email', 'enum'].includes(f.type));
  const [columns, setColumns] = useState<string[]>([]);
  useMemo(() => { if (selected) setColumns(loadView(selected.uid, selected.fields)); }, [selected?.uid]);

  const isSingle = selected?.kind === 'singleType';
  const sp = selected?.spacePrefix || 'default';
  const listPath = selected ? (isSingle ? `${sp}/${selected.singularName}` : `${sp}/${selected.pluralName}`) : '';

  const filterParams = useMemo(() => {
    const out: Record<string, string | number | undefined> = {
      sort: `${sortField}:${sortDir}`,
      'pagination[page]': page,
      'pagination[pageSize]': 25,
    };
    if (search && titleField) out[`filters[${titleField.name}][$containsi]`] = search;
    if (recycle) out.withDeleted = 'true';
    for (const f of filters) {
      const key = `filters[${f.field}][${f.op}]`;
      out[key] = f.value;
    }
    return out;
  }, [search, filters, page, sortField, sortDir, recycle, titleField]);

  const records = useQuery({
    queryKey: ['records', selectedUid, filterParams],
    enabled: !!selected && !isSingle,
    queryFn: () => apiFetch<{ data: any[]; meta: any }>(`/api/${listPath}${qs(filterParams)}`),
  });

  const single = useQuery({
    queryKey: ['single', selectedUid],
    enabled: !!selected && isSingle,
    queryFn: () => apiFetch<{ data: any }>(`/api/${listPath}`).then((r) => r.data),
  });

  function toggleSort(field: string) {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
  }

  async function doAction(method: 'DELETE' | 'POST', url: string) {
    try {
      const res = await apiFetch(url, { method });
      toast.success('操作成功');
      qc.invalidateQueries({ queryKey: ['records', selectedUid] });
      qc.invalidateQueries({ queryKey: ['single', selectedUid] });
      return res;
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '操作失败');
      return null;
    }
  }

  async function deleteRecord(id: number, force = false) {
    if (!window.confirm(force ? '确认彻底删除？不可恢复' : '确认删除？软删除可在回收站恢复')) return;
    await doAction('DELETE', `/api/${listPath}/${id}${force ? '?force=true' : ''}`);
  }

  async function batchDelete() {
    if (!selectedIds.length) return;
    if (!window.confirm(`确认删除选中的 ${selectedIds.length} 条？`)) return;
    for (const id of selectedIds) await doAction('DELETE', `/api/${listPath}/${id}`);
    setSelectedIds([]);
  }

  function saveView(cols: string[]) {
    if (selected) localStorage.setItem(`taboo_view_${selected.uid}`, JSON.stringify(cols));
    setColumns(cols);
    setShowColumns(false);
  }

  const pagination = records.data?.meta?.pagination;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
      <Card>
        <CardHeader title="内容类型" subtitle={`空间 /api/${spacePrefix}`} />
        <CardContent className="space-y-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
            {([
              ['all', '全部'],
              ['collectionType', '集合'],
              ['singleType', '单一'],
              ['component', '组件'],
            ] as const).map(([key, label]) => (
              <button key={key} onClick={() => { setKindFilter(key); setSelectedUid(null); setPage(1); }}
                className={cn('flex-1 rounded-md px-2 py-1 font-medium', kindFilter === key ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500 dark:text-slate-400')}>
                {label}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            {types.isLoading && <div className="flex justify-center py-8"><Spinner /></div>}
            {displayTypes.map((t) => (
              <button key={t.uid} onClick={() => { setSelectedUid(t.uid); setPage(1); setSearch(''); setFilters([]); setSelectedIds([]); setRecycle(false); }}
                className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                  selectedUid === t.uid ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800')}>
                <span className="font-medium">{t.name}</span>
                <Badge color={t.kind === 'singleType' ? 'blue' : t.kind === 'component' ? 'indigo' : 'slate'}>{t.kind === 'singleType' ? '单一' : t.kind === 'component' ? '组件' : '集合'}</Badge>
              </button>
            ))}
            {displayTypes.length === 0 && <p className="py-8 text-center text-sm text-slate-400">当前筛选下暂无类型</p>}
          </div>
        </CardContent>
      </Card>

      <div className="lg:col-span-3">
        {!selected ? (
          <Card><CardContent><EmptyState title="请选择一个内容类型" /></CardContent></Card>
        ) : selected.kind === 'component' ? (
          <Card><CardContent><EmptyState title="组件不存储内容" description="组件用于复用字段组合，请到「内容构建器」编辑" /></CardContent></Card>
        ) : (
          <Card>
            <CardHeader
              title={selected.name}
              actions={
                <>
                  {!isSingle && <Button variant="outline" size="sm" onClick={() => setShowColumns(true)}><Columns3 className="h-4 w-4" /> 列设置</Button>}
                  <Button size="sm" onClick={() => setFormRecord('new')}><Plus className="h-4 w-4" /> 新建</Button>
                </>
              }
            />
            <CardContent className="space-y-3">
              {isSingle ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-500">单一类型只有一条数据。</p>
                  <Button variant="outline" size="sm" onClick={() => setFormRecord(single.data || null)}><Pencil className="h-4 w-4" /> 编辑内容</Button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[200px] flex-1">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                      <Input className="pl-8" placeholder={titleField ? `搜索${titleField.label}...` : '搜索...'} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                    </div>
                    <Button variant={recycle ? 'primary' : 'outline'} size="sm" onClick={() => { setRecycle((v) => !v); setPage(1); }}>
                      <Trash2 className="h-4 w-4" /> {recycle ? '回收站' : '回收站'}
                    </Button>
                    {selectedIds.length > 0 && <Button variant="danger" size="sm" onClick={batchDelete}>删除({selectedIds.length})</Button>}
                  </div>

                  {/* 可视化筛选器 */}
                  <FilterBar fields={selected.fields} filters={filters} onAdd={(f) => { setFilters((prev) => [...prev, f]); setPage(1); }} onRemove={(i) => setFilters((prev) => prev.filter((_, idx) => idx !== i))} onClear={() => { setFilters([]); setPage(1); }} show={showFilter} onToggle={() => setShowFilter((v) => !v)} />

                  {records.isLoading ? (
                    <div className="flex justify-center py-12"><Spinner /></div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
                            <th className="py-2 pr-2"><input type="checkbox" className="h-4 w-4" checked={selectedIds.length > 0 && (records.data?.data || []).every((r: any) => selectedIds.includes(r.id))} onChange={(e) => setSelectedIds(e.target.checked ? (records.data?.data || []).map((r: any) => r.id) : [])} /></th>
                            <th className="py-2 pr-2">ID</th>
                            <th className="py-2 pr-2">documentId</th>
                            {columns.map((name) => {
                              const f = selected.fields.find((x) => x.name === name);
                              if (!f) return null;
                              return <th key={name} className="cursor-pointer py-2 pr-3 hover:text-slate-700" onClick={() => toggleSort(f.name)}>{f.label}{sortField === f.name ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}</th>;
                            })}
                            <th className="py-2 pr-2">创建时间</th>
                            <th className="py-2 text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {(records.data?.data || []).map((r: any) => (
                            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-2 pr-2"><input type="checkbox" className="h-4 w-4" checked={selectedIds.includes(r.id)} onChange={(e) => setSelectedIds((prev) => (e.target.checked ? [...prev, r.id] : prev.filter((x) => x !== r.id)))} /></td>
                              <td className="py-2 pr-2 font-mono text-xs text-slate-400">{r.id}</td>
                              <td className="max-w-[120px] truncate py-2 pr-2 font-mono text-[11px] text-slate-400" title={r.documentId}>{r.documentId}</td>
                              {columns.map((name) => {
                                const f = selected.fields.find((x) => x.name === name);
                                if (!f) return null;
                                return <td key={name} className="max-w-[200px] truncate py-2 pr-3 text-slate-700 dark:text-slate-200">{cellText(r, f)}</td>;
                              })}
                              <td className="py-2 pr-2 text-xs text-slate-400">{formatDate(r.createdAt)}</td>
                              <td className="py-2 text-right">
                                <div className="flex justify-end gap-1">
                                  {recycle ? (
                                    <>
                                      <button className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30" title="恢复" onClick={() => doAction('POST', `/api/${listPath}/${r.id}/restore`)}><Undo2 className="h-4 w-4" /></button>
                                      <button className="rounded p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30" title="彻底删除" onClick={() => deleteRecord(r.id, true)}><Trash2 className="h-4 w-4" /></button>
                                    </>
                                  ) : (
                                    <>
                                      {selected.options?.publish !== false && (
                                        <>
                                          {r.publishedAt ? (
                                            <button className="rounded p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30" title="取消发布" onClick={() => doAction('POST', `/api/${listPath}/${r.id}/unpublish`)}><X className="h-4 w-4" /></button>
                                          ) : (
                                            <button className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30" title="发布" onClick={() => doAction('POST', `/api/${listPath}/${r.id}/publish`)}><Rocket className="h-4 w-4" /></button>
                                          )}
                                        </>
                                      )}
                                      <button className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => setFormRecord(r)}><Pencil className="h-4 w-4" /></button>
                                      <button className="rounded p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30" onClick={() => deleteRecord(r.id)}><Trash2 className="h-4 w-4" /></button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                          {(records.data?.data || []).length === 0 && (
                            <tr><td colSpan={columns.length + 5} className="py-12 text-center text-slate-400">{recycle ? '回收站为空' : '暂无数据'}</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {pagination && (
                    <div className="flex items-center justify-between text-sm text-slate-500">
                      <span>共 {pagination.total} 条</span>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>上一页</Button>
                        <span>{pagination.page} / {pagination.pageCount}</span>
                        <Button variant="outline" size="sm" disabled={page >= pagination.pageCount} onClick={() => setPage((p) => p + 1)}>下一页</Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {formRecord && selected && (
        <RecordForm
          ct={selected}
          record={formRecord === 'new' ? null : (isSingle ? single.data : formRecord)}
          collectionTypes={collectionTypes}
          components={components}
          onClose={() => setFormRecord(null)}
          onSaved={() => { setFormRecord(null); qc.invalidateQueries({ queryKey: ['records', selectedUid] }); qc.invalidateQueries({ queryKey: ['single', selectedUid] }); qc.invalidateQueries({ queryKey: ['dash-stats'] }); }}
        />
      )}

      {showColumns && selected && (
        <Modal open onClose={() => setShowColumns(false)} title="列设置" footer={<Button onClick={() => saveView(columns)}>确定</Button>}>
          <div className="space-y-2">
            {selected.fields.filter(displayable).map((f) => (
              <label key={f.name} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input type="checkbox" checked={columns.includes(f.name)} onChange={(e) => setColumns((prev) => (e.target.checked ? [...prev, f.name] : prev.filter((x) => x !== f.name)))} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                {f.label} <span className="text-xs text-slate-400">{f.name}</span>
              </label>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function FilterBar({ fields, filters, onAdd, onRemove, onClear, show, onToggle }: {
  fields: Field[]; filters: FilterItem[];
  onAdd: (f: FilterItem) => void; onRemove: (i: number) => void; onClear: () => void;
  show: boolean; onToggle: () => void;
}) {
  const scalar = fields.filter((f) => ['text', 'textarea', 'number', 'boolean', 'date', 'email', 'enum', 'uid'].includes(f.type));
  const [field, setField] = useState('');
  const [op, setOp] = useState('$containsi');
  const [value, setValue] = useState('');
  const builtins = [
    { name: 'documentId', label: 'documentId（内置）' },
    { name: 'publishedAt', label: 'publishedAt（内置）' },
    { name: 'createdAt', label: '创建时间（内置）' },
    { name: 'updatedAt', label: '更新时间（内置）' },
  ];
  const allFields = [...builtins, ...scalar.map((f) => ({ name: f.name, label: f.label }))];

  function add() {
    if (!field) return;
    onAdd({ field, op, value: ['$null', '$notNull'].includes(op) ? 'true' : value });
    setValue('');
  }

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
      <div className="flex items-center gap-2">
        <button className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300" onClick={onToggle}><Filter className="h-3.5 w-3.5" /> 筛选器 {filters.length > 0 && `(${filters.length})`}</button>
        {filters.length > 0 && <button className="text-xs text-red-500 hover:underline" onClick={onClear}>清除全部</button>}
      </div>
      {show && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[140px]"><p className="mb-1 text-[11px] text-slate-400">字段</p><Select value={field} onChange={(e) => setField(e.target.value)}><option value="">选择字段</option>{allFields.map((f) => <option key={f.name} value={f.name}>{f.label}</option>)}</Select></div>
          <div className="min-w-[130px]"><p className="mb-1 text-[11px] text-slate-400">条件</p><Select value={op} onChange={(e) => setOp(e.target.value)}>{OPS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select></div>
          {!['$null', '$notNull'].includes(op) && (
            <div className="min-w-[140px]"><p className="mb-1 text-[11px] text-slate-400">值</p><Input value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} /></div>
          )}
          <Button size="sm" onClick={add}>添加</Button>
        </div>
      )}
      {filters.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f, i) => (
            <span key={i} className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
              {f.field} {OPS.find((o) => o.value === f.op)?.label || f.op} {f.value}
              <button onClick={() => onRemove(i)}><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
