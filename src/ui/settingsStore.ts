// Настройки игрока в zustand: любое изменение сразу проверяется и сохраняется в spindle:settings.
import { create } from 'zustand';
import { loadSettings, validateSettings, type Settings } from '../platform/settings';
import { createStorage } from '../platform/storage';
import { resolveLang, t, type Lang, type StringKey } from './strings';

const storage = createStorage();

export interface SettingsStore {
  settings: Settings;
  update(patch: Partial<Settings>): void;
}

export const useSettings = create<SettingsStore>()((set, get) => ({
  settings: loadSettings(storage),
  update(patch) {
    const settings = validateSettings({ ...get().settings, ...patch });
    storage.saveSettings(settings);
    set({ settings });
  },
}));

/** Язык интерфейса с учётом 'auto' */
export function useLang(): Lang {
  const language = useSettings((s) => s.settings.language);
  return resolveLang(language, navigator.language);
}

/** Функция перевода на текущем языке; компонент перерисуется при смене языка */
export function useT(): (key: StringKey, vars?: Record<string, string | number>) => string {
  const lang = useLang();
  return (key, vars) => t(key, lang, vars);
}
