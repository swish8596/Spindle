// Рекорд, тема, настройки и звук в localStorage. В приватном режиме браузера доступ к хранилищу бросает исключения,
// поэтому каждое обращение обёрнуто, а ошибки молча дают пустое хранилище.

export type StorageBackend = Pick<Storage, 'getItem' | 'setItem'>;

const BEST_KEY = 'spindle:best';
const THEME_KEY = 'spindle:theme';
const AUDIO_KEY = 'spindle:audio';
const SETTINGS_KEY = 'spindle:settings';

export interface AudioPrefs {
  volume: number;
  muted: boolean;
}

function defaultBackend(): StorageBackend | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function createStorage(backend: StorageBackend | null = defaultBackend()) {
  return {
    loadBest(): number {
      try {
        const n = Number(backend?.getItem(BEST_KEY) ?? 0);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      } catch {
        return 0;
      }
    },
    saveBest(n: number): void {
      try {
        backend?.setItem(BEST_KEY, String(n));
      } catch {
        // рекорд не сохранится, но игра продолжится
      }
    },
    /** id темы как есть; проверяет его вызывающий (themeIndexById) */
    loadTheme(): string | null {
      try {
        return backend?.getItem(THEME_KEY) ?? null;
      } catch {
        return null;
      }
    },
    saveTheme(id: string): void {
      try {
        backend?.setItem(THEME_KEY, id);
      } catch {
        // тема не запомнится, но игра продолжится
      }
    },
    /** Громкость и mute; null — ничего не сохранено или запись повреждена */
    loadAudio(): AudioPrefs | null {
      try {
        const raw: unknown = JSON.parse(backend?.getItem(AUDIO_KEY) ?? 'null');
        if (typeof raw !== 'object' || raw === null) return null;
        const { volume, muted } = raw as Record<string, unknown>;
        if (typeof volume !== 'number' || !Number.isFinite(volume) || typeof muted !== 'boolean')
          return null;
        return { volume: Math.min(1, Math.max(0, volume)), muted };
      } catch {
        return null;
      }
    },
    saveAudio(prefs: AudioPrefs): void {
      try {
        backend?.setItem(AUDIO_KEY, JSON.stringify(prefs));
      } catch {
        // настройки звука не запомнятся, но игра продолжится
      }
    },
    /** Настройки как есть после JSON.parse; null — нет записи или она не JSON. Проверяет validateSettings */
    loadSettings(): unknown {
      try {
        return JSON.parse(backend?.getItem(SETTINGS_KEY) ?? 'null');
      } catch {
        return null;
      }
    },
    saveSettings(settings: object): void {
      try {
        backend?.setItem(SETTINGS_KEY, JSON.stringify(settings));
      } catch {
        // настройки не запомнятся, но игра продолжится
      }
    },
  };
}
