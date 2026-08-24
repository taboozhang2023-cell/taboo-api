import { create } from 'zustand';

export type ThemeMode = 'light' | 'dark' | 'system';

const KEY = 'taboo_theme';

export function getTheme(): ThemeMode {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}

export function applyTheme(): void {
  const mode = getTheme();
  const dark =
    mode === 'dark' ||
    (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

interface ThemeState {
  theme: ThemeMode;
  set: (t: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: getTheme(),
  set: (t) => {
    localStorage.setItem(KEY, t);
    applyTheme();
    set({ theme: t });
  },
}));
