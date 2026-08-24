import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, Pencil, Save } from 'lucide-react';
import { CONTENT_KINDS, FIELD_TYPES, RELATION_TYPES, type ContentKind, type FieldType } from '@taboo/shared';
import { apiFetch, ApiError } from '../../lib/api';
import { Badge, Button, Card, CardContent, CardHeader, EmptyState, Input, Label, Modal, Select, Spinner, Switch, Textarea } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useSpaceStore } from '../../stores/space';
import { cn } from '../../lib/utils';

interface Field { name: string; label: string; type: FieldType; options?: Record<string, unknown>; }
interface ContentType {
  id: number; uid: string; kind: ContentKind; name: string; singularName: string; pluralName: string;
  description?: string | null; tableName?: string | null; spaceId?: number | null; spacePrefix?: string | null;
  options?: { publish?: boolean; softDelete?: boolean };
  fields: Field[];
}

const kindLabel: Record<ContentKind, string> = { collectionType: '集合类型', singleType: '单一类型', component: '组件' };

export default function BuilderPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const { spaceId } = useSpaceStore();
  const [kind, setKind] = useState<ContentKind>('collectionType');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [draft, setDraft] = useState<ContentType | null>(null);
  const [dirty, setDirty] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [cloneFor, setCloneFor] = useState<ContentType | null>(null);
  const [editingField, setEditingField] = useState<{ index: number; field: Field } | null>(null);
  const [creatingField, setCreatingField] = useState(false);
  const [saving, setSaving] = useState(false);

  const types = useQuery({
    queryKey: ['content-types', kind, spaceId],
    queryFn: () => apiFetch<{ data: ContentType[] }>(`/api/admin/content-types?kind=${kind}${spaceId ? `&spaceId=${spaceId}` : ''}`).then((r) => r.data),
  });
  const allTypes = useQuery({
    queryKey: ['content-types', 'all'],
    queryFn: () => apiFetch<{ data: ContentType[] }>(`/api/admin/content-types`).then((r) => r.data),
  });

  const selected = types.data?.find((t) => t.uid === selectedUid);

  useEffect(() => {
    if (selected && !dirty) setDraft(JSON.parse(JSON.stringify(selected)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUid, types.data]);

  const collectionTypes = useMemo(() => (allTypes.data || []).filter((t) => t.kind !== 'component'), [allTypes.data]);
  const components = useMemo(() => (allTypes.data || []).filter((t) => t.kind === 'component'), [allTypes.data]);

  function patchDraft(patch: Partial<ContentType>) {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setDirty(true);
  }
  function patchField(index: number, patch: Partial<Field>) {
    setDraft((prev) => (prev ? { ...prev, fields: prev.fields.map((f, i) => (i === index ? { ...f, ...patch } : f)) } : prev));
    setDirty(true);
  }
  function addField(field: Field) {
    setDraft((prev) => (prev ? { ...prev, fields: [...prev.fields, field] } : prev));
    setDirty(true);
    setCreatingField(false);
  }
  function removeField(index: number) {
    setDraft((prev) => (prev ? { ...prev, fields: prev.fields.filter((_, i) => i !== index) } : prev));
    setDirty(true);
  }
  function moveField(index: number, dir: -1 | 1) {
    setDraft((prev) => {
      if (!prev) return prev;
      const fields = [...prev.fields];
      const j = index + dir;
      if (j < 0 || j >= fields.length) return prev;
      [fields[index], fields[j]] = [fields[j], fields[index]];
      return { ...prev, fields };
    });
    setDirty(true);
  }

  async function saveType() {
    if (!draft) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/content-types/${draft.uid}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: draft.name, kind: draft.kind, singularName: draft.singularName, pluralName: draft.pluralName,
          description: draft.description,
          options: { publish: draft.options?.publish !== false, softDelete: draft.options?.softDelete !== false },
          fields: draft.fields,
        }),
      });
      toast.success('已保存并更新数据库表');
      setDirty(false);
      await qc.invalidateQueries({ queryKey: ['content-types'] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '保存失败');
    } finally { setSaving(false); }
  }

  async function deleteType() {
    if (!draft) return;
    if (!window.confirm(`确认删除「${draft.name}」？删除字段会丢失数据，请谨慎。`)) return;
    try {
      await apiFetch(`/api/admin/content-types/${draft.uid}`, { method: 'DELETE' });
      toast.success('已删除');
      setSelectedUid(null); setDraft(null);
      await qc.invalidateQueries({ queryKey: ['content-types'] });
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '删除失败'); }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {CONTENT_KINDS.map((k) => (
            <button key={k.value} onClick={() => { setKind(k.value); setSelectedUid(null); setDraft(null); setDirty(false); }}
              className={cn('rounded-md px-4 py-1.5 text-sm font-medium', kind === k.value ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500 dark:text-slate-400')}>
              {k.label}
            </button>
          ))}
        </div>
        <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> 新建{kindLabel[kind]}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title={`${kindLabel[kind]}（当前空间）`} />
          <CardContent className="space-y-1">
            {types.isLoading && <div className="flex justify-center py-8"><Spinner /></div>}
            {types.data?.map((t) => (
              <button key={t.uid} onClick={() => { setSelectedUid(t.uid); setDirty(false); }}
                className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                  selectedUid === t.uid ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800')}>
                <span className="font-medium">{t.name}</span>
                <Badge color={t.kind === 'component' ? 'blue' : 'slate'}>{t.fields.length} 字段</Badge>
              </button>
            ))}
            {types.data?.length === 0 && <p className="py-8 text-center text-sm text-slate-400">当前空间暂无类型</p>}
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          {!draft ? (
            <Card><CardContent><EmptyState title="请选择一个类型" description="或点击右上角新建" /></CardContent></Card>
          ) : (
            <Card>
              <CardHeader
                title={draft.name}
                subtitle={`${draft.singularName} · /api/${draft.spacePrefix || 'default'}/${draft.pluralName} · 表 ${draft.tableName || '（组件无表）'}`}
                actions={
                  <>
                    <Button variant="outline" size="sm" onClick={() => setCloneFor(draft)}><Copy className="h-4 w-4" /> 克隆</Button>
                    <Button variant="outline" size="sm" onClick={deleteType}><Trash2 className="h-4 w-4" /> 删除</Button>
                    <Button size="sm" onClick={saveType} loading={saving} disabled={!dirty}><Save className="h-4 w-4" /> 保存{dirty ? ' *' : ''}</Button>
                  </>
                }
              />
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
                  <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Switch checked={draft.options?.publish !== false} onChange={(v) => patchDraft({ options: { ...draft.options, publish: v } })} /> 发布标记（publishedAt）
                  </label>
                  <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Switch checked={draft.options?.softDelete !== false} onChange={(v) => patchDraft({ options: { ...draft.options, softDelete: v } })} /> 软删除（回收站）
                  </label>
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">字段（{draft.fields.length}）</span>
                  <Button size="sm" variant="secondary" onClick={() => setCreatingField(true)}><Plus className="h-4 w-4" /> 添加字段</Button>
                </div>

                {draft.fields.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm text-slate-800 dark:text-slate-200">{f.name}</span>
                        <Badge color="indigo">{FIELD_TYPES.find((t) => t.value === f.type)?.label || f.type}</Badge>
                        {f.options?.required ? <Badge color="red">必填</Badge> : null}
                        {f.options?.unique ? <Badge color="amber">唯一</Badge> : null}
                        {f.options?.private ? <Badge color="slate">私有</Badge> : null}
                      </div>
                      <p className="truncate text-xs text-slate-400">{f.label}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => moveField(i, -1)} disabled={i === 0}><ArrowUp className="h-4 w-4" /></button>
                      <button className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => moveField(i, 1)} disabled={i === draft.fields.length - 1}><ArrowDown className="h-4 w-4" /></button>
                      <button className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setEditingField({ index: i, field: f })}><Pencil className="h-4 w-4" /></button>
                      <button className="rounded p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30" onClick={() => removeField(i)}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
                {draft.fields.length === 0 && <EmptyState title="暂无字段" description="点击「添加字段」开始构建" />}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {showCreate && (
        <CreateTypeModal kind={kind} defaultSpaceId={spaceId || undefined} onClose={() => setShowCreate(false)}
          onCreated={(uid) => { setShowCreate(false); qc.invalidateQueries({ queryKey: ['content-types'] }); setSelectedUid(uid); setDirty(false); }} />
      )}
      {cloneFor && (
        <CloneModal source={cloneFor} onClose={() => setCloneFor(null)}
          onDone={(uid) => { setCloneFor(null); qc.invalidateQueries({ queryKey: ['content-types'] }); setSelectedUid(uid); setDirty(false); }} />
      )}
      {(creatingField || editingField) && (
        <FieldModal
          field={editingField?.field || null}
          allFields={draft?.fields || []}
          collectionTypes={collectionTypes}
          components={components}
          onClose={() => { setCreatingField(false); setEditingField(null); }}
          onSubmit={(f) => { if (editingField) patchField(editingField.index, f); else addField(f); setEditingField(null); }}
        />
      )}
    </div>
  );
}

function CreateTypeModal({ kind, defaultSpaceId, onClose, onCreated }: { kind: ContentKind; defaultSpaceId?: number; onClose: () => void; onCreated: (uid: string) => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [singularName, setSingularName] = useState('');
  const [pluralName, setPluralName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name || !singularName) { toast.error('请填写显示名和单数名'); return; }
    setLoading(true);
    try {
      const res = await apiFetch<{ data: { uid: string } }>('/api/admin/content-types', {
        method: 'POST',
        body: JSON.stringify({
          name, kind, singularName,
          pluralName: kind === 'collectionType' ? pluralName || singularName : undefined,
          description, spaceId: kind === 'component' ? undefined : defaultSpaceId, fields: [],
        }),
      });
      toast.success('类型已创建，请添加字段后保存');
      onCreated(res.data.uid);
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '创建失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title={`新建${kindLabel[kind]}`} footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading}>创建</Button></>}>
      <div className="space-y-4">
        <div><Label>显示名（中文）</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：文章" /></div>
        <div><Label>单数名（英文，唯一标识）</Label><Input value={singularName} onChange={(e) => setSingularName(e.target.value)} placeholder="如：article" /></div>
        {kind === 'collectionType' && <div><Label>复数名（英文，用于路由）</Label><Input value={pluralName} onChange={(e) => setPluralName(e.target.value)} placeholder="如：articles" /></div>}
        <div><Label>描述</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
      </div>
    </Modal>
  );
}

function CloneModal({ source, onClose, onDone }: { source: ContentType; onClose: () => void; onDone: (uid: string) => void }) {
  const toast = useToast();
  const spaces = useQuery({ queryKey: ['spaces'], queryFn: () => apiFetch<{ data: { id: number; name: string; prefix: string }[] }>('/api/admin/spaces').then((r) => r.data) });
  const [spaceId, setSpaceId] = useState<number>(source.spaceId || 0);
  const [name, setName] = useState(`${source.name} 副本`);
  const [singularName, setSingularName] = useState(`${source.singularName}-copy`);
  const [pluralName, setPluralName] = useState(`${source.pluralName}-copies`);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!spaceId) { toast.error('请选择目标空间'); return; }
    setLoading(true);
    try {
      const res = await apiFetch<{ data: { uid: string } }>(`/api/admin/content-types/${source.uid}/clone`, {
        method: 'POST',
        body: JSON.stringify({ spaceId, name, singularName, pluralName }),
      });
      toast.success('克隆成功');
      onDone(res.data.uid);
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '克隆失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title={`克隆「${source.name}」`} footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading}>克隆</Button></>}>
      <div className="space-y-3">
        <div><Label>目标空间</Label><Select value={String(spaceId)} onChange={(e) => setSpaceId(Number(e.target.value))}><option value="0">请选择</option>{(spaces.data || []).map((s) => <option key={s.id} value={s.id}>{s.name}（/api/{s.prefix}）</option>)}</Select></div>
        <div><Label>新显示名</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><Label>新单数名</Label><Input value={singularName} onChange={(e) => setSingularName(e.target.value)} /></div>
        <div><Label>新复数名</Label><Input value={pluralName} onChange={(e) => setPluralName(e.target.value)} /></div>
      </div>
    </Modal>
  );
}

function FieldModal({ field, allFields, collectionTypes, components, onClose, onSubmit }: {
  field: Field | null; allFields: Field[]; collectionTypes: ContentType[]; components: ContentType[];
  onClose: () => void; onSubmit: (f: Field) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(field?.name || '');
  const [label, setLabel] = useState(field?.label || '');
  const [type, setType] = useState<FieldType>(field?.type || 'text');
  const [options, setOptions] = useState<Record<string, unknown>>(field?.options || {});
  function setOpt(key: string, value: unknown) { setOptions((prev) => ({ ...prev, [key]: value })); }

  function submit() {
    if (!name || !label) { toast.error('请填写字段名和显示名'); return; }
    if (!field && allFields.some((f) => f.name === name)) { toast.error('字段名已存在'); return; }
    onSubmit({ name, label, type, options });
  }

  const isText = ['text', 'textarea', 'uid', 'password', 'email'].includes(type);
  const enumOptions = (options.enum as string[]) || [];

  return (
    <Modal open onClose={onClose} title={field ? '编辑字段' : '添加字段'} wide footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit}>{field ? '保存' : '添加'}</Button></>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><Label>字段名（英文 key，可大写对齐 Strapi）</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：Title" disabled={!!field} /></div>
        <div><Label>显示名（中文）</Label><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="如：标题" /></div>
        <div className="sm:col-span-2"><Label>字段类型</Label><Select value={type} onChange={(e) => setType(e.target.value as FieldType)}>{FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}（{t.description}）</option>)}</Select></div>
        {isText && <div><Label>最大长度</Label><Input type="number" value={String(options.maxLength ?? '')} onChange={(e) => setOpt('maxLength', e.target.value ? Number(e.target.value) : undefined)} /></div>}
        {type === 'number' && <div><Label>数字类型</Label><Select value={String(options.numberFormat || 'integer')} onChange={(e) => setOpt('numberFormat', e.target.value)}><option value="integer">整数</option><option value="bigint">大整数</option><option value="decimal">小数</option><option value="float">浮点</option></Select></div>}
        {type === 'date' && <div><Label>日期类型</Label><Select value={String(options.dateType || 'datetime')} onChange={(e) => setOpt('dateType', e.target.value)}><option value="date">日期</option><option value="datetime">日期时间</option><option value="time">时间</option></Select></div>}
        {type === 'enum' && <div className="sm:col-span-2"><Label>枚举选项（逗号分隔）</Label><Input value={enumOptions.join(',')} onChange={(e) => setOpt('enum', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} placeholder="已发布, 草稿" /></div>}
        {type === 'media' && (
          <>
            <div className="flex items-center gap-2 sm:col-span-2"><Switch checked={!!options.mediaMultiple} onChange={(v) => setOpt('mediaMultiple', v)} /><span className="text-sm text-slate-600 dark:text-slate-300">允许多个媒体</span></div>
            <div className="sm:col-span-2"><Label>允许类型（逗号，如 image,video）</Label><Input value={((options.mediaAllowedTypes as string[]) || []).join(',')} onChange={(e) => setOpt('mediaAllowedTypes', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} /></div>
          </>
        )}
        {type === 'relation' && (
          <>
            <div><Label>关系类型</Label><Select value={String(options.relationType || 'manyToOne')} onChange={(e) => setOpt('relationType', e.target.value)}>{RELATION_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></div>
            <div><Label>目标类型</Label><Select value={String(options.target || '')} onChange={(e) => setOpt('target', e.target.value)}><option value="">请选择</option>{collectionTypes.map((t) => <option key={t.uid} value={t.uid}>{t.spacePrefix}/{t.name}</option>)}</Select></div>
            <div><Label>反向字段名</Label><Input value={String(options.inversedBy || '')} onChange={(e) => setOpt('inversedBy', e.target.value)} placeholder="目标类型里的字段名" /></div>
          </>
        )}
        {type === 'component' && (
          <>
            <div><Label>组件</Label><Select value={String(options.component || '')} onChange={(e) => setOpt('component', e.target.value)}><option value="">请选择</option>{components.map((t) => <option key={t.uid} value={t.uid}>{t.name}</option>)}</Select></div>
            <div className="flex items-center gap-2"><Switch checked={!!options.repeatable} onChange={(v) => setOpt('repeatable', v)} /><span className="text-sm text-slate-600 dark:text-slate-300">可重复</span></div>
          </>
        )}
        {type === 'uid' && <div><Label>目标字段（自动生成来源）</Label><Select value={String(options.targetField || '')} onChange={(e) => setOpt('targetField', e.target.value)}><option value="">请选择</option>{allFields.map((f) => <option key={f.name} value={f.name}>{f.label}</option>)}</Select></div>}
        {!['relation', 'component', 'media', 'enum'].includes(type) && <div><Label>默认值</Label><Input value={String(options.default ?? '')} onChange={(e) => setOpt('default', e.target.value)} /></div>}
        <div className="sm:col-span-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
          <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">高级选项</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={!!options.required} onChange={(e) => setOpt('required', e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" /> 必填</label>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={!!options.unique} onChange={(e) => setOpt('unique', e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" /> 唯一</label>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={!!options.private} onChange={(e) => setOpt('private', e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" /> 私有（对外 API 隐藏）</label>
          </div>
        </div>
      </div>
    </Modal>
  );
}
