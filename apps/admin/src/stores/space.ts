import { create } from 'zustand';

interface SpaceState {
  spaceId: number | null;
  spacePrefix: string;
  setSpace: (id: number, prefix: string) => void;
}

export const useSpaceStore = create<SpaceState>((set) => ({
  spaceId: Number(localStorage.getItem('taboo_space_id')) || null,
  spacePrefix: localStorage.getItem('taboo_space_prefix') || 'default',
  setSpace: (id, prefix) => {
    localStorage.setItem('taboo_space_id', String(id));
    localStorage.setItem('taboo_space_prefix', prefix);
    set({ spaceId: id, spacePrefix: prefix });
  },
}));
