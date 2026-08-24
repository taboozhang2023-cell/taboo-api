import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, ApiError } from '../../lib/api';
import { useAuthStore } from '../../stores/auth';
import { Button, Card, CardContent, Input } from '../../components/ui';
import { useToast } from '../../components/Toast';

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const setUser = useAuthStore((s) => s.setUser);
  const user = useAuthStore((s) => s.user);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      toast.error('请输入原密码和新密码');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('新密码长度至少 6 位');
      return;
    }
    if (newPassword !== confirm) {
      toast.error('两次输入的新密码不一致');
      return;
    }
    setLoading(true);
    try {
      await apiFetch('/api/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      if (user) setUser({ ...user, mustChangePassword: false });
      toast.success('密码修改成功');
      navigate('/', { replace: true });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : '修改失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
      <Card className="w-full max-w-md">
        <CardContent>
          <h1 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100">修改密码</h1>
          <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
            {user?.mustChangePassword ? '首次登录需设置新密码后才能进入系统。' : '请输入原密码并设置新密码。'}
          </p>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">原密码</label>
              <Input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} autoFocus />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">新密码</label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="至少 6 位" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">确认新密码</label>
              <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" size="lg" loading={loading}>确认修改</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
