import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import type { FieldType } from '@taboo/shared';
import { apiFetch, ApiError, buildQuery } from '../../lib/api';
import { Button, Input, Label, Modal, Select, Spinner, Switch, Textarea } from '../../components/ui';
import { useToast } from '../../components/Toast';
import RichTextEditor from '../../components/RichTextEditor';
import BlocksEditor from '../../components/BlocksEditor';
import MediaPicker from '../../components/MediaPicker';
import { useSpaceStore } from '../../stores/space';

interface Field { name: string; label: string; type: FieldType; options?: Record<string, any>; }
interface ContentType {
  uid: string; kind: string; name: string; singularName: string; pluralName: string; spacePrefix?: string | null; fields: Field[];
}

function titleOf(ct: ContentType, row: Record<string, any>): string {
  const f = ct.fields.find((x) => ['text', 'uid', 'email', 'enum'].includes(x.type));
  return f ? (row[f.name] ?? `#${row.id}`) : `#${row.id}`;
}

function initValue(f: Field, record: Record<string, any> | null): any {
  if (record && record[f.name] !== undefined) return record[f.name];
  const d = f.options?.default;
  if (d !== undefined && d !== null && d !== '') return d;
  switch (f.type) {
    case 'boolean': return false;
    case 'media': return [];
    case 'json': return null;
    case 'component': return f.options?.repeatable ? [] : null;
    case 'richtext': return { type: 'doc', content: [] };
    case 'blocks': return [];
    default: return '';
  }
}

export default function RecordForm({
  ct, record, collectionTypes, components, onClose, onSaved,
}: {
  ct: ContentType;
  record: Record<string, any> | null;
  collectionTypes: ContentType[];
  components: ContentType[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const { spacePrefix } = useSpaceStore();
  const isEdit = !!record;
  const [values, setValues] = useState<Record<string, any>>(() => {
    const v: Record<string, any> = {};
    for (const f of ct.fields) v[f.name] = initValue(f, record);
    return v;
  });
  const [saving, setSaving] = useState(false);
  const [pickingField, setPickingField] = useState<string | null>(null);

  const media = useQuery({ queryKey: ['media-map', spacePrefix], queryFn: () => apiFetch<{ data: any[] }>(`/api/admin/media?spacePrefix=${spacePrefix}`).then((r) => r.data) });
  const mediaMap = useMemo(() => {
    const m = new Map<number, any>();
    for (const f of media.data || []) m.set(f.id, f);
    return m;
  }, [media.data]);

  function set(field: string, value: any) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function buildPayload(): Record<string, any> {
    const payload: Record<string, any> = {};
    for (const f of ct.fields) {
      const v = values[f.name];
      const rt = f.options?.relationType;
      if (f.type === 'relation' && rt === 'oneToMany') continue;
      if (f.type === 'password' && isEdit && (v === '' || v == null)) continue;
      if (f.type === 'json') {
        if (typeof v === 'string') {
          try { payload[f.name] = JSON.parse(v || 'null'); } catch { payload[f.name] = v; }
        } else payload[f.name] = v;
        continue;
      }
      if (f.type === 'relation' && (rt === 'manyToOne' || rt === 'oneToOne')) {
        payload[f.name] = v === '' || v == null ? null : Number(v);
        continue;
      }
      if (f.type === 'relation' && rt === 'manyToMany') {
        payload[f.name] = Array.isArray(v) ? v.map(Number) : [];
        continue;
      }
      if (f.type === 'number') { payload[f.name] = v === '' ? null : Number(v); continue; }
      if (f.type === 'boolean') { payload[f.name] = !!v; continue; }
      payload[f.name] = v;
    }
    return payload;
  }

  async function submit() {
    for (const f of ct.fields) {
      if (f.options?.required) {
        const v = values[f.name];
        if (v === '' || v == null || (Array.isArray(v) && v.length === 0)) {
          toast.error(`「${f.label}」为必填项`);
          return;
        }
      }
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      const sp = ct.spacePrefix || 'default';
      if (ct.kind === 'singleType') {
        // 单一类型：GET/PUT /api/{空间}/{单数名}（upsert，无 /:id）
        await apiFetch(`/api/${sp}/${ct.singularName}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else if (isEdit) {
        await apiFetch(`/api/${sp}/${ct.pluralName}/${record.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch(`/api/${sp}/${ct.pluralName}`, { method: 'POST', body: JSON.stringify(payload) });
      }
      toast.success('已保存');
      onSaved();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`${isEdit ? '编辑' : '新建'}${ct.name}`} wide footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={saving}>保存</Button></>}>
      <div className="space-y-4">
        {ct.fields.map((f) => (
          <div key={f.name}>
            <Label>
              {f.label}
              {f.options?.required && <span className="ml-1 text-red-500">*</span>}
              {f.options?.private && <span className="ml-2 rounded bg-slate-100 px-1 text-xs text-slate-400 dark:bg-slate-800">私有</span>}
            </Label>
            <FieldInput field={f} value={values[f.name]} onChange={(v) => set(f.name, v)} ct={ct} collectionTypes={collectionTypes} components={components} mediaMap={mediaMap} onPick={() => setPickingField(f.name)} />
          </div>
        ))}
      </div>

      {pickingField && (
        <MediaPicker
          open={!!pickingField}
          spacePrefix={spacePrefix}
          multiple={ct.fields.find((f) => f.name === pickingField)?.options?.mediaMultiple}
          onClose={() => setPickingField(null)}
          onSelect={(ids) => {
            const f = ct.fields.find((x) => x.name === pickingField);
            set(pickingField!, f?.options?.mediaMultiple ? ids : ids[0] || null);
          }}
        />
      )}
    </Modal>
  );
}

function FieldInput({ field, value, onChange, ct, collectionTypes, components, mediaMap, onPick }: {
  field: Field;
  value: any;
  onChange: (v: any) => void;
  ct: ContentType;
  collectionTypes: ContentType[];
  components: ContentType[];
  mediaMap: Map<number, any>;
  onPick: () => void;
}) {
  const o = field.options || {};
  switch (field.type) {
    case 'textarea':
      return <Textarea value={value ?? ''} onChange={(e) => onChange(e.target.value)} rows={3} />;
    case 'richtext':
      return <RichTextEditor value={value} onChange={onChange} />;
    case 'blocks':
      return <BlocksEditor value={value} onChange={onChange} />;
    case 'number':
      return <Input type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'boolean':
      return <div className="pt-1"><Switch checked={!!value} onChange={onChange} /></div>;
    case 'date':
      return <Input type={o.dateType === 'date' ? 'date' : o.dateType === 'time' ? 'time' : 'datetime-local'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'enum':
      return (
        <Select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">请选择</option>
          {(o.enum || []).map((x: string) => <option key={x} value={x}>{x}</option>)}
        </Select>
      );
    case 'media':
      return <MediaField value={value} multiple={!!o.mediaMultiple} mediaMap={mediaMap} onChange={onChange} onPick={onPick} />;
    case 'json':
      return <Textarea value={typeof value === 'string' ? value : JSON.stringify(value ?? null, null, 2)} onChange={(e) => onChange(e.target.value)} rows={4} className="font-mono text-xs" />;
    case 'uid':
      return <Input value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="留空自动生成" />;
    case 'password':
      return <Input type="password" value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={value ? '留空则不修改' : ''} />;
    case 'relation': {
      const rt = o.relationType;
      const target = collectionTypes.find((t) => t.uid === o.target) || components.find((t) => t.uid === o.target);
      if (!target) return <p className="text-sm text-slate-400">目标类型不存在</p>;
      if (rt === 'oneToMany') return <p className="text-sm text-slate-400">该关系在目标类型「{target.name}」侧维护</p>;
      if (rt === 'manyToMany') return <RelationMulti target={target} value={value || []} onChange={onChange} />;
      return <RelationSelect target={target} value={value} onChange={onChange} />;
    }
    case 'component': {
      const comp = components.find((t) => t.uid === o.component);
      if (!comp) return <p className="text-sm text-slate-400">组件不存在</p>;
      return <ComponentField comp={comp} value={value} repeatable={!!o.repeatable} components={components} mediaMap={mediaMap} onChange={onChange} />;
    }
    default:
      return <Input value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={o.placeholder} />;
  }
}

function MediaField({ value, multiple, mediaMap, onChange, onPick }: {
  value: any; multiple: boolean; mediaMap: Map<number, any>; onChange: (v: any) => void; onPick: () => void;
}) {
  const ids: number[] = multiple ? (Array.isArray(value) ? value : []) : value != null ? [Number(value)] : [];
  return (
    <div className="space-y-2">
      {ids.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {ids.map((id) => {
            const m = mediaMap.get(id);
            return (
              <div key={id} className="group relative">
                {m?.mime?.startsWith('image/') ? (
                  <img src={m.thumbUrl || m.url} className="h-16 w-16 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">文件</div>
                )}
                <button type="button" className="absolute -right-1.5 -top-1.5 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white group-hover:flex" onClick={() => onChange(multiple ? ids.filter((x) => x !== id) : null)}>×</button>
              </div>
            );
          })}
        </div>
      )}
      <Button type="button" variant="outline" size="sm" onClick={onPick}>{ids.length ? '更换' : '选择媒体'}</Button>
    </div>
  );
}

function RelationSelect({ target, value, onChange }: { target: ContentType; value: any; onChange: (v: any) => void }) {
  const path = `${target.spacePrefix || 'default'}/${target.kind === 'singleType' ? target.singularName : target.pluralName}`;
  const q = useQuery({ queryKey: ['rel', target.uid], queryFn: () => apiFetch<{ data: any[] }>(`/api/${path}?pagination[pageSize]=100`).then((r) => r.data) });
  return (
    <Select value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}>
      <option value="">请选择</option>
      {(q.data || []).map((r) => <option key={r.id} value={r.id}>{titleOf(target, r)}</option>)}
    </Select>
  );
}

function RelationMulti({ target, value, onChange }: { target: ContentType; value: number[]; onChange: (v: number[]) => void }) {
  const path = `${target.spacePrefix || 'default'}/${target.kind === 'singleType' ? target.singularName : target.pluralName}`;
  const q = useQuery({ queryKey: ['rel-multi', target.uid], queryFn: () => apiFetch<{ data: any[] }>(`/api/${path}?pagination[pageSize]=100`).then((r) => r.data) });
  if (q.isLoading) return <Spinner />;
  return (
    <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
      {(q.data || []).map((r) => (
        <label key={r.id} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={value.includes(r.id)}
            onChange={(e) => onChange(e.target.checked ? [...value, r.id] : value.filter((x) => x !== r.id))}
            className="h-4 w-4 rounded border-slate-300 text-brand-600"
          />
          {titleOf(target, r)}
        </label>
      ))}
      {q.data?.length === 0 && <p className="text-xs text-slate-400">目标类型暂无数据</p>}
    </div>
  );
}

function ComponentField({ comp, value, repeatable, components, mediaMap, onChange }: {
  comp: ContentType; value: any; repeatable: boolean; components: ContentType[]; mediaMap: Map<number, any>; onChange: (v: any) => void;
}) {
  const items: any[] = repeatable ? (Array.isArray(value) ? value : []) : [value ?? {}];

  function setItem(index: number, patch: Record<string, any>) {
    const next = items.map((it, i) => (i === index ? { ...it, ...patch } : it));
    onChange(repeatable ? next : next[0]);
  }

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      {items.map((item, idx) => (
        <div key={idx} className="space-y-2">
          {repeatable && items.length > 1 && (
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">#{idx + 1}</span>
              <button type="button" className="text-red-500" onClick={() => onChange(items.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4" /></button>
            </div>
          )}
          {comp.fields.map((f) => (
            <div key={f.name}>
              <Label>{f.label}</Label>
              <FieldInput field={f} value={item[f.name]} onChange={(v) => setItem(idx, { [f.name]: v })} ct={comp} collectionTypes={[]} components={components} mediaMap={mediaMap} onPick={() => {}} />
            </div>
          ))}
        </div>
      ))}
      {repeatable && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, {}])}><Plus className="h-4 w-4" /> 添加一项</Button>
      )}
    </div>
  );
}
