import { useEffect, useRef, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Boxes, ChevronDown, Database, FileText, FolderOpen, KeyRound, LayoutDashboard,
  LogOut, Menu, Monitor, Moon, Settings, Sun, User as UserIcon, X,
} from 'lucide-react';
import { useAuthStore } from '../stores/auth';
import { useThemeStore, type ThemeMode } from '../stores/theme';
import { useSpaceStore } from '../stores/space';
import { apiFetch } from '../lib/api';
import { cn } from '../lib/utils';
import { hasAnySpacePermission, hasAnySystemPermission, hasPermission, type Permission } from '../lib/permissions';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  /** 返回 true 时菜单可见；permissions 为 null（超管）恒可见 */
  visible?: (permissions: Permission[] | null | undefined) => boolean;
}

const navItems: NavItem[] = [
  { to: '/', label: '首页', icon: LayoutDashboard, end: true },
  {
    to: '/builder',
    label: '内容构建器',
    icon: Boxes,
    visible: (perms) => hasPermission(perms, 'read', 'content-types'),
  },
  {
    to: '/manager',
    label: '内容管理器',
    icon: Database,
    visible: (perms) => hasAnySpacePermission(perms, 'read'),
  },
  {
    to: '/media',
    label: '媒体库',
    icon: FolderOpen,
    visible: (perms) => hasAnySpacePermission(perms, 'read'),
  },
  {
    to: '/settings',
    label: '设置',
    icon: Settings,
    visible: (perms) => hasAnySystemPermission(perms, ['settings', 'users', 'roles', 'api-tokens'], 'read'),
  },
  {
    to: '/docs',
    label: 'API 文档',
    icon: FileText,
    visible: (perms) => hasAnySpacePermission(perms, 'read'),
  },
];

function SpaceSwitcher() {
  const { spacePrefix, setSpace } = useSpaceStore();
  const [spaces, setSpaces] = useState<{ id: number; name: string; prefix: string }[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 按当前用户权限拉取可访问空间（无需 content-types 权限）
    apiFetch<{ data: { id: number; name: string; prefix: string }[] }>('/api/admin/spaces/accessible')
      .then((r) => {
        const list = r.data || [];
        setSpaces(list);
        // 当前缓存的空间不在可访问列表中时，自动切到第一个可用空间
        if (list.length > 0 && !list.some((s) => s.prefix === spacePrefix)) {
          setSpace(list[0].id, list[0].prefix);
        } else {
          const cur = list.find((s) => s.prefix === spacePrefix);
          if (cur && !localStorage.getItem('taboo_space_id')) setSpace(cur.id, cur.prefix);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const current = spaces.find((s) => s.prefix === spacePrefix);

  return (
    <div className="relative" ref={boxRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        title="切换空间（API 前缀）"
      >
        <Boxes className="h-3.5 w-3.5" />
        <span className="hidden sm:block">{current?.name || spacePrefix}</span>
        <span className="rounded bg-brand-50 px-1 font-mono text-[10px] text-brand-600 dark:bg-brand-900/50 dark:text-brand-300">{spacePrefix}</span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <p className="px-3 py-1.5 text-[11px] text-slate-400">切换空间（决定 /api/前缀/... 与媒体范围）</p>
          {spaces.length === 0 && <p className="px-3 py-2 text-xs text-slate-400">没有可访问的空间，请联系管理员分配权限</p>}
          {spaces.map((s) => (
            <button
              key={s.id}
              onClick={() => { setSpace(s.id, s.prefix); setOpen(false); }}
              className={`flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 ${s.prefix === spacePrefix ? 'text-brand-600 dark:text-brand-300' : 'text-slate-700 dark:text-slate-200'}`}
            >
              <span>{s.name}</span>
              <span className="font-mono text-[10px] text-slate-400">/api/{s.prefix}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AppLayout() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const { theme, set } = useThemeStore();
  // 注意：超管的 permissions 是 null（= 全部权限），不能被 ?? 折叠成空数组；
  // undefined 仅表示 /me 尚未返回，此时按无权限处理，加载完成后自动恢复。
  const permissions = user ? user.permissions : undefined;
  const visibleNav = navItems.filter((item) => !item.visible || item.visible(permissions));
  const location = useLocation();
  // 深链接防护：当前路径不在可见菜单中（无对应权限）时回到首页；
  // 用户信息尚未加载完成时先显示加载态，避免误判。
  const pathAllowed = visibleNav.some((i) => (i.to === '/' ? location.pathname === '/' : location.pathname.startsWith(i.to)));
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiFetch<{ data: never }>('/api/admin/auth/me')
      .then((r) => {
        const u = (r as { data: { mustChangePassword: boolean } }).data;
        setUser(u as never);
        if ((u as { mustChangePassword: boolean }).mustChangePassword) navigate('/change-password');
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  async function handleLogout() {
    try {
      await apiFetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    logout();
    navigate('/login');
  }

  function cycleTheme() {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    set(order[(order.indexOf(theme) + 1) % order.length]);
  }

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  return (
    <div className="flex h-full">
      {/* 侧边栏 */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b border-slate-200 px-4 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">T</div>
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">内容管理器</span>
          <button className="ml-auto text-slate-400 lg:hidden" onClick={() => setSidebarOpen(false)}><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100',
                )
              }
            >
              <item.icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* 主区域 */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
          <button className="text-slate-500 lg:hidden" onClick={() => setSidebarOpen(true)}><Menu className="h-5 w-5" /></button>
          <div className="ml-auto flex items-center gap-1.5">
            <SpaceSwitcher />
            <button
              onClick={cycleTheme}
              title={`主题：${theme === 'light' ? '浅色' : theme === 'dark' ? '深色' : '跟随系统'}`}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ThemeIcon className="h-[18px] w-[18px]" />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-medium text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                  {(user?.username || 'A').slice(0, 1).toUpperCase()}
                </div>
                <span className="hidden text-sm font-medium text-slate-700 dark:text-slate-200 sm:block">{user?.username || '...'}</span>
                {user?.role?.name && (
                  <span className="hidden rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-600 dark:bg-brand-900/50 dark:text-brand-300 md:block">
                    {user.role.name}
                  </span>
                )}
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full z-50 mt-1 w-48 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                  <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700" onClick={() => { setMenuOpen(false); navigate('/settings'); }}>
                    <UserIcon className="h-4 w-4" /> 个人界面
                  </button>
                  <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700" onClick={() => { setMenuOpen(false); navigate('/change-password'); }}>
                    <KeyRound className="h-4 w-4" /> 修改密码
                  </button>
                  <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
                  <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" /> 退出登录
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {!user ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">加载中…</div>
          ) : !pathAllowed ? (
            <Navigate to="/" replace />
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
