import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiFetch, ApiError } from '../../lib/api';
import { useAuthStore } from '../../stores/auth';
import { Button, Input } from '../../components/ui';
import { useToast } from '../../components/Toast';

const USERNAME_KEY = 'taboo_remember_username';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [identifier, setIdentifier] = useState(localStorage.getItem(USERNAME_KEY) || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier || !password) {
      toast.error('请输入账号和密码');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: { mustChangePassword: boolean } }>('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      if (rememberMe) localStorage.setItem(USERNAME_KEY, identifier);
      else localStorage.removeItem(USERNAME_KEY);
      setAuth(res.user as never, res.token);
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname;
      if (res.user.mustChangePassword) {
        navigate('/change-password', { replace: true });
      } else {
        navigate(from || '/', { replace: true });
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '登录失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-col items-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-xl font-bold text-white">T</div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">内容管理器</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">登录你的管理后台</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">账号</label>
            <Input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="用户名 / 邮箱 / 手机号" autoFocus />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">密码</label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="请输入密码" />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            记住我（7 天内免登录）
          </label>
          <Button type="submit" className="w-full" size="lg" loading={loading}>登录</Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">默认账号 admin / Admin@123456（首次登录需改密）</p>
      </div>
    </div>
  );
}
