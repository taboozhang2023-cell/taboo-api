import { create } from 'zustand';
import { getToken, setToken } from '../lib/api';
import type { Permission } from '../lib/permissions';

export interface UserInfo {
  id: number;
  username: string;
  email?: string | null;
  phone?: string | null;
  avatarMediaId?: number | null;
  isActive: boolean;
  mustChangePassword: boolean;
  role?: { id: number; name: string; code: string } | null;
  /** 角色编码（super-admin 视为超管） */
  roleCode?: string;
  /** 权限列表；null = 全部权限（超级管理员） */
  permissions?: Permission[] | null;
}

interface AuthState {
  token: string | null;
  user: UserInfo | null;
  setAuth: (user: UserInfo, token: string) => void;
  setUser: (user: UserInfo) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: getToken(),
  user: null,
  setAuth: (user, token) => {
    setToken(token);
    set({ user, token });
  },
  setUser: (user) => set({ user }),
  logout: () => {
    setToken(null);
    set({ user: null, token: null });
  },
}));
