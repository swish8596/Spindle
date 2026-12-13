// Режим замеров ?bench: бот играет сам, забег бессмертен, через BENCH_DURATION секунд — панель результатов.

/** Длительность замера (с) */
export const BENCH_DURATION = 60;
/** Разогрев до начала замера (с): компиляция шейдеров и первые кадры в статистику не идут */
export const BENCH_WARMUP = 2;
/** Ёмкость буфера кадров: 60 с при частоте до 136 Гц */
export const BENCH_FRAME_CAPACITY = 8192;
/** Как часто обновлять прогресс на панели (с) */
export const BENCH_REFRESH = 0.25;

export function isBench(search: string): boolean {
  return new URLSearchParams(search).has('bench');
}

/** Счётчики для поиска утечек и лишних перерисовок; пишутся только в ?bench и ?debug */
export const benchCounters = { commits: 0, listeners: 0 };

/** onRender для React Profiler; в production-сборке Profiler его не зовёт */
export const countCommit = (): void => void benchCounters.commits++;

/**
 * Считает разницу addEventListener и removeEventListener по всему документу.
 * shortcut: повторное добавление того же слушателя тоже считается, поэтому смотреть на рост, а не на абсолют.
 */
export function countListeners(): void {
  const proto = EventTarget.prototype;
  const add = proto.addEventListener;
  const remove = proto.removeEventListener;
  proto.addEventListener = function (...args: Parameters<typeof add>) {
    benchCounters.listeners++;
    return add.apply(this, args);
  };
  proto.removeEventListener = function (...args: Parameters<typeof remove>) {
    benchCounters.listeners--;
    return remove.apply(this, args);
  };
}

/** Занятая куча JS в МБ, если браузер её отдаёт (только Chromium) */
export function heapMb(): number | null {
  const m = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  return m ? m.usedJSHeapSize / 2 ** 20 : null;
}
