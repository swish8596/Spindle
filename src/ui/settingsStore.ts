// Настройки игрока в zustand: любое изменение сразу проверяется, сохраняется в spindle:settings
// и применяется к звуку, тачу, анимации и языку без перезагрузки.
import { create } from 'zustand';
import { audio } from '../audio';
import { touchSettings } from '../input/touch';
import { prefersReducedMotion, setReducedMotionForced } from '../platform/device';
import { loadSettings, validateSettings, type Settings } from '../platform/settings';
import { createStorage } from '../platform/storage';
import { resolveLang, t, type Lang, type StringKey } from './strings';

const storage = createStorage();

export interface SettingsStore {
  settings: Settings;
  /** Открыто окно настроек: пока оно открыто, нажатия не запускают забег */
  open: boolean;
  update(patch: Partial<Settings>): void;
  setOpen(open: boolean): void;
}

export const useSettings = create<SettingsStore>()((set, get) => ({
  settings: loadSettings(storage),
  open: false,
  update(patch) {
    const settings = validateSettings({ ...get().settings, ...patch });
    storage.saveSettings(settings);
    set({ settings });
  },
  setOpen(open) {
    set({ open });
  },
}));

function apply(s: Settings): void {
  audio.setVolume(s.volume);
  audio.setMuted(s.muted);
  touchSettings.sensitivity = s.touchSensitivity;
  setReducedMotionForced(s.reducedMotion === 'on');
  const root = document.documentElement;
  root.lang = resolveLang(s.language, navigator.language);
  // одна метка для CSS: системная настройка или настройка игрока
  root.toggleAttribute('data-reduced-motion', prefersReducedMotion());
}

/** Применяет настройки сейчас и при каждом изменении, M переключает звук; возвращает отписку */
export function bindSettings(): () => void {
  apply(useSettings.getState().settings);
  const unsubscribe = useSettings.subscribe((s, prev) => {
    if (s.settings !== prev.settings) apply(s.settings);
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.code !== 'KeyM' || e.repeat || e.target instanceof HTMLInputElement) return;
    const { settings, update } = useSettings.getState();
    update({ muted: !settings.muted });
  };
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMedia = () => apply(useSettings.getState().settings);
  window.addEventListener('keydown', onKey);
  media.addEventListener('change', onMedia);
  return () => {
    unsubscribe();
    window.removeEventListener('keydown', onKey);
    media.removeEventListener('change', onMedia);
  };
}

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
