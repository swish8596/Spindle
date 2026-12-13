// Рекорд в localStorage. В приватном режиме браузера доступ к хранилищу бросает исключения,
// поэтому каждое обращение обёрнуто, а ошибки молча дают пустое хранилище.

export type StorageBackend = Pick<Storage, 'getItem' | 'setItem'>;

const BEST_KEY = 'spindle:best';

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
  };
}
