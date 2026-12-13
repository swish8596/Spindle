// Выбранная тема оформления: индекс в THEMES, запоминается в localStorage.
import { create } from 'zustand';
import { createStorage } from '../platform/storage';
import { THEMES, themeIndexById } from '../scene/palettes';

const storage = createStorage();

export interface ThemeStore {
  theme: number;
  setTheme(theme: number): void;
}

export const useTheme = create<ThemeStore>()((set) => ({
  theme: themeIndexById(storage.loadTheme()),
  setTheme(theme) {
    storage.saveTheme(THEMES[theme]!.id);
    set({ theme });
  },
}));
