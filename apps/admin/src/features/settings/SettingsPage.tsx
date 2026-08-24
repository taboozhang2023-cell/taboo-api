import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Boxes, Copy, History, KeyRound, Palette, Plus, ShieldCheck, Sparkles, Trash2, Users } from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import { cn, formatDate } from '../../lib/utils';
import { Badge, Button, Card, CardContent, CardHeader, Input, Label, Modal, Select, Spinner, Switch, Textarea } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useThemeStore, type ThemeMode } from '../../stores/theme';
import { useAuthStore } from '../../stores/auth';

const tabs = [
  { key: 'spaces', label: '空间', icon: Boxes },
  { key: 'roles', label: '角色', icon: ShieldCheck },
  { key: 'users', label: '用户', icon: Users },
  { key: 'tokens', label: 'API 令牌', icon: KeyRound },
  { key: 'audit', label: '审计日志', icon: History },
  { key: 'media', label: '媒体库配置', icon: 'media' },
  { key: 'appearance', label: '外观', icon: Palette },
  { key: 'profile', label: '个人界面', icon: 'profile' },
];

export default function SettingsPage() {
  const [tab, setTab] = useState('roles');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={cn('rounded-md px-4 py-1.5 text-sm font-medium', tab === t.key ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500 dark:text-slate-400')}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'spaces' && <SpacesTab />}
      {tab === 'roles' && <RolesTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'tokens' && <TokensTab />}
      {tab === 'audit' && <AuditTab />}
      {tab === 'media' && <MediaSettingsTab />}
      {tab === 'appearance' && <AppearanceTab />}
      {tab === 'profile' && <ProfileTab />}
    </div>
  );
}

// ===== 角色 =====
function RolesTab() {
  const toast = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  const roles = useQuery({ queryKey: ['roles'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/roles').then((r) => r.data) });

  async function del(r: any) {
    if (!window.confirm(`确认删除角色「${r.name}」？`)) return;
    try {
      await apiFetch(`/api/admin/roles/${r.id}`, { method: 'DELETE' });
      toast.success('已删除');
      qc.invalidateQueries({ queryKey: ['roles'] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '删除失败');
    }
  }

  return (
    <Card>
      <CardHeader title="角色管理" actions={<Button size="sm" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> 新建角色</Button>} />
      <CardContent>
        <div className="space-y-2">
          {roles.data?.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 dark:border-slate-700">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-100">{r.name}</span>
                  {r.code === 'super-admin' && <Badge color="indigo">超级管理员</Badge>}
                  {r.isDefault && <Badge color="green">默认</Badge>}
                </div>
                <p className="text-xs text-slate-400">{r.description || r.code}</p>
              </div>
              <span className="text-xs text-slate-400">{r.permissions === null ? '全部权限' : `${(r.permissions || []).length} 项权限`}</span>
              <Button variant="outline" size="sm" disabled={r.code === 'super-admin'} onClick={() => setEditing(r)}>权限</Button>
              <Button variant="ghost" size="sm" disabled={r.code === 'super-admin'} onClick={() => del(r)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
            </div>
          ))}
          {roles.data?.length === 0 && <p className="py-8 text-center text-sm text-slate-400">暂无角色</p>}
        </div>
      </CardContent>

      {creating && <RoleCreateModal onClose={() => setCreating(false)} onDone={() => { setCreating(false); qc.invalidateQueries({ queryKey: ['roles'] }); }} />}
      {editing && <RolePermissionModal role={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); qc.invalidateQueries({ queryKey: ['roles'] }); }} />}
    </Card>
  );
}

function RoleCreateModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name || !code) { toast.error('请填写名称和编码'); return; }
    setLoading(true);
    try {
      await apiFetch('/api/admin/roles', { method: 'POST', body: JSON.stringify({ name, code, description, permissions: [] }) });
      toast.success('角色已创建');
      onDone();
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '创建失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title="新建角色" footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading}>创建</Button></>}>
      <div className="space-y-3">
        <div><Label>名称</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：内容管理员" /></div>
        <div><Label>编码（英文）</Label><Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="如：content-manager" /></div>
        <div><Label>描述</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
      </div>
    </Modal>
  );
}

function RolePermissionModal({ role, onClose, onDone }: { role: any; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  // 与后端一致：权限内容仅超级管理员可写，其他人进入即只读
  const canEdit = user?.roleCode === 'super-admin' || user?.permissions === null;
  const [perms, setPerms] = useState<any[]>(role.permissions || []);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('__system__');
  const subjects = useQuery({ queryKey: ['perm-subjects'], queryFn: () => apiFetch<{ data: { key: string; label: string }[] }>('/api/admin/roles/permission-subjects').then((r) => r.data) });

  const actions = ['create', 'read', 'update', 'delete'] as const;
  const actionLabel: Record<string, string> = { create: '新建', read: '读取', update: '更新', delete: '删除' };

  const has = (subject: string, action: string) => perms.some((p) => p.subject === subject && p.action === action);
  function toggle(subject: string, action: string) {
    setPerms((prev) => {
      const exists = prev.some((p) => p.subject === subject && p.action === action);
      return exists ? prev.filter((p) => !(p.subject === subject && p.action === action)) : [...prev, { subject, action }];
    });
  }
  function setSubject(subject: string, on: boolean) {
    setPerms((prev) => {
      const rest = prev.filter((p) => p.subject !== subject);
      return on ? [...rest, ...actions.map((a) => ({ subject, action: a }))] : rest;
    });
  }
  function setColumn(action: string, on: boolean, groupSubjects: string[]) {
    setPerms((prev) => {
      const rest = prev.filter((p) => !(p.action === action && groupSubjects.includes(p.subject)));
      return on ? [...rest, ...groupSubjects.map((s) => ({ subject: s, action }))] : rest;
    });
  }
  function setGroup(items: { key: string }[], on: boolean) {
    setPerms((prev) => {
      const keys = items.map((s) => s.key);
      const rest = prev.filter((p) => !keys.includes(p.subject));
      return on ? [...rest, ...items.flatMap((s) => actions.map((a) => ({ subject: s.key, action: a })))] : rest;
    });
  }

  // 分组：系统模块（无前缀）+ 各空间（取 key 第一个 : 前的部分）
  const all = subjects.data || [];
  const groups = useMemo(() => {
    const map = new Map<string, { key: string; label: string }[]>();
    for (const s of all) {
      const prefix = s.key.includes(':') ? s.key.split(':')[0] : '__system__';
      if (!map.has(prefix)) map.set(prefix, []);
      map.get(prefix)!.push(s);
    }
    return [...map.entries()];
  }, [all]);

  const current = groups.find(([p]) => p === activeTab) || groups[0];
  const items = current?.[1] || [];
  const allKeys = all.map((s) => s.key);
  const allChecked = actions.every((a) => all.every((s) => has(s.key, a)));
  const groupChecked = items.length > 0 && actions.every((a) => items.every((s) => has(s.key, a)));

  async function submit() {
    setLoading(true);
    try {
      await apiFetch(`/api/admin/roles/${role.id}`, { method: 'PUT', body: JSON.stringify({ permissions: perms }) });
      toast.success('权限已保存');
      onDone();
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '保存失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title={`编辑「${role.name}」权限`} wide footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading} disabled={!canEdit}>保存</Button></>}>
      {/* Tab：系统模块 / 各空间 */}
      <div className="mb-3 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        {groups.map(([prefix, list]) => {
          const done = actions.every((a) => list.every((s) => has(s.key, a)));
          return (
            <button
              key={prefix}
              onClick={() => setActiveTab(prefix)}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium',
                activeTab === prefix ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500 dark:text-slate-400',
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', done ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600')} />
              {prefix === '__system__' ? '系统模块' : `空间 ${prefix}`}
            </button>
          );
        })}
      </div>

      {!canEdit && (
        <div className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
          仅超级管理员可修改角色权限，当前为只读视图
        </div>
      )}

      {/* 工具栏：整体全选 + 当前组全选 */}
      <div className={cn('mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400', !canEdit && 'pointer-events-none opacity-60')}>
        <span>{current?.[0] === '__system__' ? '系统模块' : `空间 ${current?.[0]}`} · {items.length} 项</span>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600" checked={allChecked} onChange={(e) => { const on = e.target.checked; for (const s of all) setSubject(s.key, on); }} />
            整体全选（全部空间）
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600" checked={groupChecked} onChange={(e) => setGroup(items, e.target.checked)} />
            本组全选
          </label>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
              <th className="py-2 pr-3">类型 / 模块</th>
              {actions.map((a) => (
                <th key={a} className="py-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span>{actionLabel[a]}</span>
                    <label className="cursor-pointer text-[10px] text-slate-400">
                      <input type="checkbox" className="mr-0.5 h-3 w-3" checked={items.every((s) => has(s.key, a))} onChange={(e) => setColumn(a, e.target.checked, items.map((s) => s.key))} />
                      全选
                    </label>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((s) => (
              <tr key={s.key}>
                <td className="py-2 pr-3 text-slate-700 dark:text-slate-200">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600" checked={actions.every((a) => has(s.key, a))} onChange={(e) => setSubject(s.key, e.target.checked)} />
                    {s.label}
                  </label>
                </td>
                {actions.map((a) => (
                  <td key={a} className="py-2 text-center">
                    <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600" checked={has(s.key, a)} onChange={() => toggle(s.key, a)} />
                  </td>
                ))}
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-400">该分组暂无条目</td></tr>}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

// ===== 用户 =====
function UsersTab() {
  const toast = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any | 'new'>(null);

  const users = useQuery({ queryKey: ['users'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/users').then((r) => r.data) });

  async function del(u: any) {
    if (!window.confirm(`确认删除用户「${u.username}」？`)) return;
    try { await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' }); toast.success('已删除'); qc.invalidateQueries({ queryKey: ['users'] }); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : '删除失败'); }
  }

  async function reset(u: any) {
    const pw = window.prompt('请输入新密码（至少 6 位）：');
    if (!pw) return;
    try { await apiFetch(`/api/admin/users/${u.id}/reset-password`, { method: 'POST', body: JSON.stringify({ password: pw }) }); toast.success('已重置密码'); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : '重置失败'); }
  }

  return (
    <Card>
      <CardHeader title="用户管理" actions={<Button size="sm" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> 新建用户</Button>} />
      <CardContent>
        <div className="space-y-2">
          {users.data?.map((u) => (
            <div key={u.id} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 dark:border-slate-700">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-medium text-brand-700 dark:bg-brand-900 dark:text-brand-200">{(u.username || '?').slice(0, 1).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-100">{u.username}</span>
                  {!u.isActive && <Badge color="red">已停用</Badge>}
                </div>
                <p className="text-xs text-slate-400">{u.email || '-'}{u.phone ? ` · ${u.phone}` : ''}</p>
              </div>
              <Badge color="indigo">{u.role?.name || '无角色'}</Badge>
              <Button variant="outline" size="sm" onClick={() => setEditing(u)}>编辑</Button>
              <Button variant="ghost" size="sm" onClick={() => reset(u)}>重置密码</Button>
              <Button variant="ghost" size="sm" onClick={() => del(u)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
            </div>
          ))}
        </div>
      </CardContent>
      {editing && <UserModal user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); qc.invalidateQueries({ queryKey: ['users'] }); }} />}
    </Card>
  );
}

function UserModal({ user, onClose, onDone }: { user: any | null; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState({ username: user?.username || '', email: user?.email || '', phone: user?.phone || '', password: '', roleId: user?.roleId || '', isActive: user ? user.isActive : true });
  const [loading, setLoading] = useState(false);
  const roles = useQuery({ queryKey: ['roles'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/roles').then((r) => r.data) });

  async function submit() {
    setLoading(true);
    try {
      const body: any = { username: form.username, email: form.email || null, phone: form.phone || null, roleId: form.roleId ? Number(form.roleId) : null, isActive: form.isActive };
      if (!user || form.password) body.password = form.password;
      if (user) await apiFetch(`/api/admin/users/${user.id}`, { method: 'PUT', body: JSON.stringify(body) });
      else await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(body) });
      toast.success('已保存');
      onDone();
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '保存失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title={user ? '编辑用户' : '新建用户'} footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading}>保存</Button></>}>
      <div className="space-y-3">
        <div><Label>用户名</Label><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
        <div><Label>邮箱</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><Label>手机号</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div><Label>{user ? '密码（留空则不修改）' : '密码'}</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <div><Label>角色</Label><Select value={String(form.roleId)} onChange={(e) => setForm({ ...form, roleId: e.target.value })}><option value="">无</option>{(roles.data || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></div>
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><Switch checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} /> 启用</label>
      </div>
    </Modal>
  );
}

// ===== API 令牌 =====
function TokensTab() {
  const toast = useToast();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [shown, setShown] = useState<{ name: string; token: string } | null>(null);

  const tokens = useQuery({ queryKey: ['api-tokens'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/api-tokens').then((r) => r.data) });

  async function revoke(t: any) {
    if (!window.confirm(`确认撤销令牌「${t.name}」？`)) return;
    try { await apiFetch(`/api/admin/api-tokens/${t.id}`, { method: 'DELETE' }); toast.success('已撤销'); qc.invalidateQueries({ queryKey: ['api-tokens'] }); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : '撤销失败'); }
  }

  return (
    <Card>
      <CardHeader title="API 令牌" subtitle="用于对外内容 API 鉴权（Authorization: Bearer <token>）" actions={<Button size="sm" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> 新建令牌</Button>} />
      <CardContent>
        <div className="space-y-2">
          {tokens.data?.map((t) => (
            <div key={t.id} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 dark:border-slate-700">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-800 dark:text-slate-100">{t.name}</p>
                <p className="text-xs text-slate-400">
                  {t.type === 'full-access' ? `继承角色：${t.role?.name || '-'}` : '自定义权限'} · 创建于 {formatDate(t.createdAt)}
                  {t.expiresAt ? ` · 过期于 ${formatDate(t.expiresAt)}` : ''}
                </p>
              </div>
              {t.expiresAt && new Date(t.expiresAt) < new Date() ? <Badge color="red">已过期</Badge> : <Badge color="green">有效</Badge>}
              <Button variant="ghost" size="sm" onClick={() => revoke(t)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
            </div>
          ))}
          {tokens.data?.length === 0 && <p className="py-8 text-center text-sm text-slate-400">暂无令牌</p>}
        </div>
      </CardContent>
      {creating && <TokenCreateModal onClose={() => setCreating(false)} onDone={(name, token) => { setCreating(false); setShown({ name, token }); qc.invalidateQueries({ queryKey: ['api-tokens'] }); }} />}
      {shown && (
        <Modal open onClose={() => setShown(null)} title="令牌创建成功" footer={<Button onClick={() => setShown(null)}>我已复制</Button>}>
          <p className="mb-3 text-sm text-slate-500">请立即复制保存，此令牌只显示一次：</p>
          <div className="flex items-center gap-2">
            <Input readOnly value={shown.token} className="font-mono" />
            <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(shown.token); toast.success('已复制'); }}><Copy className="h-4 w-4" /></Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}

function TokenCreateModal({ onClose, onDone }: { onClose: () => void; onDone: (name: string, token: string) => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [type, setType] = useState('full-access');
  const [roleId, setRoleId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [loading, setLoading] = useState(false);
  const roles = useQuery({ queryKey: ['roles'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/roles').then((r) => r.data) });

  async function submit() {
    if (!name) { toast.error('请填写名称'); return; }
    setLoading(true);
    try {
      const res = await apiFetch<{ data: { name: string; token: string } }>('/api/admin/api-tokens', { method: 'POST', body: JSON.stringify({ name, type, roleId: type === 'full-access' && roleId ? Number(roleId) : null, expiresAt: expiresAt || null }) });
      onDone(res.data.name, res.data.token);
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '创建失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title="新建 API 令牌" footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading}>创建</Button></>}>
      <div className="space-y-3">
        <div><Label>名称</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：前端调用" /></div>
        <div><Label>类型</Label><Select value={type} onChange={(e) => setType(e.target.value)}><option value="full-access">继承角色权限</option><option value="custom">自定义权限</option></Select></div>
        {type === 'full-access' && (
          <div><Label>角色</Label><Select value={roleId} onChange={(e) => setRoleId(e.target.value)}><option value="">请选择</option>{(roles.data || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></div>
        )}
        <div><Label>过期时间（可选）</Label><Input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /></div>
      </div>
    </Modal>
  );
}

// ===== 媒体库配置 =====
function MediaSettingsTab() {
  const toast = useToast();
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ data: Record<string, unknown> }>('/api/admin/settings').then((r) => setConfig(r.data['media.library'] || {}));
  }, []);

  async function save() {
    setLoading(true);
    try {
      await apiFetch('/api/admin/settings/media.library', { method: 'PUT', body: JSON.stringify({ value: config }) });
      toast.success('已保存');
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '保存失败'); } finally { setLoading(false); }
  }

  if (!config) return <Card><CardContent className="flex justify-center py-12"><Spinner /></CardContent></Card>;

  return (
    <Card>
      <CardHeader title="媒体库配置" actions={<Button size="sm" onClick={save} loading={loading}>保存</Button>} />
      <CardContent className="space-y-4 max-w-xl">
        <div>
          <Label>最大单文件大小（MB）</Label>
          <Input type="number" value={config.maxFileSizeMb ?? 20} onChange={(e) => setConfig({ ...config, maxFileSizeMb: Number(e.target.value) })} />
        </div>
        <div>
          <Label>允许的文件类型（逗号分隔，如 image,video,audio,application/pdf）</Label>
          <Input value={(config.allowedTypes || []).join(',')} onChange={(e) => setConfig({ ...config, allowedTypes: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })} />
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={!!config.generateThumbnails} onChange={(v) => setConfig({ ...config, generateThumbnails: v })} />
          <span className="text-sm text-slate-600 dark:text-slate-300">生成图片缩略图</span>
        </div>
        <div>
          <Label>缩略图宽度（px）</Label>
          <Input type="number" value={config.thumbnailSize ?? 400} onChange={(e) => setConfig({ ...config, thumbnailSize: Number(e.target.value) })} />
        </div>
      </CardContent>
    </Card>
  );
}

// ===== 外观 =====
function AppearanceTab() {
  const { theme, set } = useThemeStore();
  const options: { value: ThemeMode; label: string; desc: string }[] = [
    { value: 'light', label: '浅色', desc: '始终使用浅色主题' },
    { value: 'dark', label: '深色', desc: '始终使用深色主题' },
    { value: 'system', label: '跟随系统', desc: '跟随操作系统外观' },
  ];
  return (
    <Card>
      <CardHeader title="外观" subtitle="选择后台的显示模式" />
      <CardContent className="space-y-2">
        {options.map((o) => (
          <button key={o.value} onClick={() => set(o.value)} className={cn('flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors', theme === o.value ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800')}>
            <div className={cn('h-4 w-4 rounded-full border-2', theme === o.value ? 'border-brand-600 bg-brand-600' : 'border-slate-300 dark:border-slate-600')} />
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{o.label}</p>
              <p className="text-xs text-slate-400">{o.desc}</p>
            </div>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}

// ===== 个人界面 =====
function ProfileTab() {
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [form, setForm] = useState({ username: user?.username || '', email: user?.email || '', phone: user?.phone || '' });
  const [loading, setLoading] = useState(false);

  async function save() {
    setLoading(true);
    try {
      const r = await apiFetch<{ data: any }>('/api/admin/settings/profile/me', { method: 'PUT', body: JSON.stringify({ username: form.username, email: form.email || null, phone: form.phone || null }) });
      if (user) setUser({ ...user, username: r.data.username, email: r.data.email, phone: r.data.phone });
      toast.success('已保存');
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '保存失败'); } finally { setLoading(false); }
  }

  return (
    <Card>
      <CardHeader title="个人界面" actions={<Button size="sm" onClick={save} loading={loading}>保存</Button>} />
      <CardContent className="space-y-4 max-w-xl">
        <div><Label>用户名</Label><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
        <div><Label>邮箱</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><Label>手机号</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
      </CardContent>
    </Card>
  );
}

// ===== 审计日志 =====
function AuditTab() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const logs = useQuery({
    queryKey: ['audit-logs', page, action],
    queryFn: () => apiFetch<{ data: any[]; meta: any }>(`/api/admin/audit-logs?page=${page}&pageSize=20${action ? `&action=${action}` : ''}`).then((r) => r),
  });
  const actions = ['create', 'update', 'delete', 'soft-delete', 'force-delete', 'restore', 'publish', 'unpublish'];
  const actionLabel: Record<string, string> = {
    create: '新建', update: '更新', delete: '删除', 'soft-delete': '软删除', 'force-delete': '彻底删除', restore: '恢复', publish: '发布', unpublish: '取消发布',
  };

  return (
    <Card>
      <CardHeader
        title="审计日志"
        actions={
          <Select className="w-40" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
            <option value="">全部动作</option>
            {actions.map((a) => <option key={a} value={a}>{actionLabel[a] || a}</option>)}
          </Select>
        }
      />
      <CardContent>
        {logs.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700">
                  <th className="py-2 pr-3">时间</th><th className="py-2 pr-3">用户</th><th className="py-2 pr-3">动作</th><th className="py-2 pr-3">对象</th><th className="py-2">ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(logs.data?.data || []).map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 text-xs text-slate-400">{formatDate(l.createdAt)}</td>
                    <td className="py-2 pr-3 text-slate-700 dark:text-slate-200">{l.username || '-'}</td>
                    <td className="py-2 pr-3"><Badge color={l.action === 'delete' || l.action === 'force-delete' ? 'red' : l.action === 'create' ? 'green' : l.action === 'restore' || l.action === 'publish' ? 'blue' : 'slate'}>{actionLabel[l.action] || l.action}</Badge></td>
                    <td className="py-2 pr-3 font-mono text-xs text-slate-500">{l.subject}</td>
                    <td className="py-2 font-mono text-xs text-slate-400">{l.subjectId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {logs.data?.meta && (
          <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
            <span>共 {logs.data.meta.pagination.total} 条</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>上一页</Button>
              <span>{logs.data.meta.pagination.page} / {logs.data.meta.pagination.pageCount}</span>
              <Button variant="outline" size="sm" disabled={page >= logs.data.meta.pagination.pageCount} onClick={() => setPage((p) => p + 1)}>下一页</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ===== 空间管理 =====
function SpacesTab() {
  const toast = useToast();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);

  const spaces = useQuery({ queryKey: ['spaces', 'admin'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/spaces').then((r) => r.data) });
  const stats = useQuery({ queryKey: ['dash-spaces'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/dashboard/spaces').then((r) => r.data) });
  const statMap = useMemo(() => new Map((stats.data || []).map((s) => [s.spaceId, s])), [stats.data]);

  async function del(space: any) {
    if (!window.confirm(`确认删除空间「${space.name}」？空间下不能有类型和媒体才能删除。`)) return;
    try {
      await apiFetch(`/api/admin/spaces/${space.id}`, { method: 'DELETE' });
      toast.success('已删除');
      qc.invalidateQueries({ queryKey: ['spaces'] });
      qc.invalidateQueries({ queryKey: ['dash-spaces'] });
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '删除失败'); }
  }

  async function example(space: any) {
    if (!window.confirm(`在「${space.name}」生成基础示例？将创建一个「文章」类型并写入 2 条示例内容。`)) return;
    try {
      await apiFetch(`/api/admin/spaces/${space.id}/example`, { method: 'POST' });
      toast.success('基础示例已生成，可在内容管理器查看');
      qc.invalidateQueries({ queryKey: ['spaces'] });
      qc.invalidateQueries({ queryKey: ['dash-spaces'] });
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '生成失败'); }
  }

  return (
    <Card>
      <CardHeader
        title="空间管理"
        subtitle="每个空间 = 一个前端应用，空间名即 API 前缀（/api/{前缀}/...）"
        actions={<Button size="sm" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> 新建空间</Button>}
      />
      <CardContent>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(spaces.data || []).map((s) => {
            const st = statMap.get(s.id);
            const typeCount = st?.typeCount ?? 0;
            return (
              <div key={s.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">{s.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-brand-600 dark:text-brand-300">/api/{s.prefix}</p>
                  </div>
                  <Badge color={typeCount > 0 ? 'green' : 'slate'}>类型 {typeCount}</Badge>
                </div>
                <p className="mt-2 text-xs text-slate-400">{s.description || '暂无描述'}</p>
                <p className="mt-1 text-xs text-slate-500">内容 {st?.entries ?? 0} · 媒体 {st?.media ?? 0}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditing(s)}>编辑</Button>
                  {typeCount === 0 && (
                    <Button size="sm" variant="secondary" onClick={() => example(s)}><Sparkles className="h-4 w-4" /> 生成基础示例</Button>
                  )}
                  <Button size="sm" variant="ghost" disabled={s.prefix === 'default'} onClick={() => del(s)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              </div>
            );
          })}
          {(spaces.data || []).length === 0 && <p className="py-10 text-center text-sm text-slate-400">暂无空间</p>}
        </div>
      </CardContent>
      {creating && (
        <SpaceCreateModal
          onClose={() => setCreating(false)}
          onDone={() => { setCreating(false); qc.invalidateQueries({ queryKey: ['spaces'] }); qc.invalidateQueries({ queryKey: ['dash-spaces'] }); }}
        />
      )}
      {editing && (
        <SpaceEditModal
          space={editing}
          onClose={() => setEditing(null)}
          onDone={() => { setEditing(null); qc.invalidateQueries({ queryKey: ['spaces'] }); }}
        />
      )}
    </Card>
  );
}

function SpaceCreateModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('');
  const [description, setDescription] = useState('');
  const [withExample, setWithExample] = useState(true);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name || !prefix) { toast.error('请填写空间名称和前缀'); return; }
    setLoading(true);
    try {
      await apiFetch('/api/admin/spaces', { method: 'POST', body: JSON.stringify({ name, prefix, description, withExample }) });
      toast.success(withExample ? '空间已创建，并已生成基础示例' : '空间已创建');
      onDone();
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '创建失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title="新建空间" footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading}>创建</Button></>}>
      <div className="space-y-3">
        <div><Label>空间名称（中文）</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：我的博客" /></div>
        <div><Label>API 前缀（英文，即 /api/{'{前缀}'}/...）</Label><Input value={prefix} onChange={(e) => setPrefix(e.target.value.toLowerCase())} placeholder="如：my-blog" /></div>
        <div><Label>描述</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Switch checked={withExample} onChange={setWithExample} />
          创建后生成基础示例（「文章」类型 + 2 条示例内容，方便立即体验）
        </label>
      </div>
    </Modal>
  );
}

function SpaceEditModal({ space, onClose, onDone }: { space: any; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(space.name);
  const [description, setDescription] = useState(space.description || '');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name) { toast.error('请填写空间名称'); return; }
    setLoading(true);
    try {
      await apiFetch(`/api/admin/spaces/${space.id}`, { method: 'PUT', body: JSON.stringify({ name, description }) });
      toast.success('已保存');
      onDone();
    } catch (e) { toast.error(e instanceof ApiError ? e.message : '保存失败'); } finally { setLoading(false); }
  }

  return (
    <Modal open onClose={onClose} title={`编辑空间「${space.name}」`} footer={<><Button variant="outline" onClick={onClose}>取消</Button><Button onClick={submit} loading={loading}>保存</Button></>}>
      <div className="space-y-3">
        <div><Label>空间名称</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><Label>API 前缀（不可修改）</Label><Input value={space.prefix} disabled /></div>
        <div><Label>描述</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
      </div>
    </Modal>
  );
}
