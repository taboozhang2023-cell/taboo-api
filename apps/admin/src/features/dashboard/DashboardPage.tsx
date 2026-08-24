import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Boxes, FileText, FolderOpen, HardDrive, TrendingUp, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatBytes, formatDate } from '../../lib/utils';
import { Badge, Card, CardContent, CardHeader, Spinner } from '../../components/ui';
import { useAuthStore } from '../../stores/auth';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#0ea5e9', '#a855f7', '#14b8a6'];

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [days, setDays] = useState(7);

  const stats = useQuery({ queryKey: ['dash-stats'], queryFn: () => apiFetch<{ data: any }>('/api/admin/dashboard/stats').then((r) => r.data) });
  const charts = useQuery({ queryKey: ['dash-charts', days], queryFn: () => apiFetch<{ data: any }>(`/api/admin/dashboard/charts?days=${days}`).then((r) => r.data) });
  const recent = useQuery({ queryKey: ['dash-recent'], queryFn: () => apiFetch<{ data: any }>('/api/admin/dashboard/recent').then((r) => r.data) });
  const spaces = useQuery({ queryKey: ['dash-spaces'], queryFn: () => apiFetch<{ data: any[] }>('/api/admin/dashboard/spaces').then((r) => r.data) });
  const apiUsage = useQuery({ queryKey: ['dash-api'], queryFn: () => apiFetch<{ data: any }>('/api/admin/dashboard/api-usage').then((r) => r.data) });

  const cards = [
    { label: '内容条目', value: stats.data?.totalEntries ?? 0, icon: FileText, color: 'text-brand-600 bg-brand-50 dark:bg-brand-900/40' },
    { label: '内容类型', value: stats.data?.contentTypesCount ?? 0, icon: Boxes, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/40' },
    { label: '媒体文件', value: stats.data?.mediaFilesCount ?? 0, icon: FolderOpen, color: 'text-sky-600 bg-sky-50 dark:bg-sky-900/40' },
    { label: '用户', value: stats.data?.usersCount ?? 0, icon: Users, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/40' },
    { label: '存储占用', value: formatBytes(stats.data?.storageBytes ?? 0), icon: HardDrive, color: 'text-rose-600 bg-rose-50 dark:bg-rose-900/40' },
    { label: '今日新增', value: stats.data?.todayNew ?? 0, icon: TrendingUp, color: 'text-violet-600 bg-violet-50 dark:bg-violet-900/40' },
  ];

  return (
    <div className="space-y-6">
      {/* 用户信息 */}
      <Card>
        <CardContent className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-xl font-semibold text-brand-700 dark:bg-brand-900 dark:text-brand-200">
            {(user?.username || 'A').slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{user?.username}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {user?.role?.name || '无角色'}
              {user?.email ? ` · ${user.email}` : ''}
              {user?.phone ? ` · ${user.phone}` : ''}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-4">
              <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${c.color}`}>
                <c.icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{c.value}</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{c.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 图表 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="各内容类型条目分布" />
          <CardContent className="h-72">
            {charts.isLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.data?.byType || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="条目增长趋势"
            actions={
              <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                {[7, 30].map((d) => (
                  <button key={d} onClick={() => setDays(d)} className={`rounded-md px-3 py-1 text-xs font-medium ${days === d ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500'}`}>
                    近 {d} 天
                  </button>
                ))}
              </div>
            }
          />
          <CardContent className="h-72">
            {charts.isLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.data?.dailyGrowth || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="媒体类型占比" />
          <CardContent className="h-72">
            {charts.isLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={charts.data?.byMediaType || []} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                    {(charts.data?.byMediaType || []).map((_: unknown, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="最近上传" />
          <CardContent>
            <div className="space-y-2">
              {(recent.data?.recentMedia || []).map((m: any) => (
                <div key={m.id} className="flex items-center gap-3">
                  {m.thumbUrl || m.url ? (
                    <img src={m.thumbUrl || m.url} alt={m.name} className="h-9 w-9 rounded object-cover" />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">文件</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-700 dark:text-slate-200">{m.name}</p>
                    <p className="text-xs text-slate-400">{formatBytes(m.size)} · {formatDate(m.createdAt)}</p>
                  </div>
                </div>
              ))}
              {(!recent.data?.recentMedia || recent.data.recentMedia.length === 0) && <p className="py-8 text-center text-sm text-slate-400">暂无媒体</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 空间统计 + API 用量 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="各空间内容占比" subtitle="多前端（API 前缀）视角" />
          <CardContent className="h-64">
            {spaces.isLoading ? (
              <div className="flex h-full items-center justify-center"><Spinner /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={spaces.data || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="entries" name="内容" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="media" name="媒体" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="API 调用统计" />
          <CardContent>
            <p className="mb-3 text-3xl font-bold text-slate-900 dark:text-slate-100">{apiUsage.data?.totalRequests ?? 0}</p>
            <p className="mb-3 text-xs text-slate-400">API 令牌累计请求次数</p>
            <div className="space-y-1.5">
              {(apiUsage.data?.tokens || []).map((t: any) => (
                <div key={t.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-300">{t.name}</span>
                  <span className="text-xs text-slate-400">{t.requestCount} 次{t.lastUsedAt ? ` · ${formatDate(t.lastUsedAt)}` : ''}</span>
                </div>
              ))}
              {(apiUsage.data?.tokens || []).length === 0 && <p className="text-sm text-slate-400">暂无令牌调用</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 最近条目 */}
      <Card>
        <CardHeader title="最近条目" />        <CardContent>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(recent.data?.recentEntries || []).map((e: any) => (
              <div key={`${e.uid}-${e.id}`} className="flex items-center gap-3 py-2.5">
                <Badge color="indigo">{e.typeName}</Badge>
                <span className="truncate text-sm text-slate-700 dark:text-slate-200">{String(e.title ?? `#${e.id}`)}</span>
                <span className="ml-auto shrink-0 text-xs text-slate-400">{formatDate(e.createdAt)}</span>
              </div>
            ))}
            {(!recent.data?.recentEntries || recent.data.recentEntries.length === 0) && (
              <p className="py-8 text-center text-sm text-slate-400">暂无内容</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
