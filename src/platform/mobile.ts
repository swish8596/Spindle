// Мобильные возможности: экран не гаснет во время забега, вибрация на near-miss и удар.
// Оба API есть не везде (Wake Lock и vibrate нет в части браузеров), ошибки глушатся.
import type { Feedback } from '../game/scoring';
import { useGame } from '../game/store';
import { feedbackBus } from './bus';
import { prefersReducedMotion } from './device';

/** Вибрация на near-miss и удар (мс) */
export const VIBRATE_NEAR_MISS_MS = 10;
export const VIBRATE_HIT_MS = 40;

/** Длительность вибрации на событие забега; 0 — без вибрации */
export function vibrationFor(f: Feedback): number {
  if (f === 'near-miss') return VIBRATE_NEAR_MISS_MS;
  if (typeof f === 'object' && f.kind === 'hit') return VIBRATE_HIT_MS;
  return 0;
}

let lock: WakeLockSentinel | null = null;
let wanted = false;

async function requestLock(): Promise<void> {
  if (!wanted || lock || document.hidden || !('wakeLock' in navigator)) return;
  try {
    const l = await navigator.wakeLock.request('screen');
    // браузер сам отпускает блокировку при уходе со вкладки
    l.addEventListener('release', () => {
      if (lock === l) lock = null;
    });
    if (wanted) lock = l;
    else void l.release();
  } catch {
    // нет разрешения или режим энергосбережения
  }
}

function keepAwake(on: boolean): void {
  wanted = on;
  if (on) void requestLock();
  else {
    lock?.release().catch(() => {});
    lock = null;
  }
}

/** Подписки на стор и шину; возвращает отписку */
export function bindMobile(): () => void {
  const offStatus = useGame.subscribe((s, prev) => {
    if (s.status !== prev.status) keepAwake(s.status === 'running');
  });
  // при возвращении на вкладку блокировку нужно взять заново
  const onVisible = () => void requestLock();
  document.addEventListener('visibilitychange', onVisible);
  const offFeedback = feedbackBus.on((f) => {
    const ms = vibrationFor(f);
    if (ms === 0 || prefersReducedMotion() || !('vibrate' in navigator)) return;
    try {
      navigator.vibrate(ms);
    } catch {
      // вибрация запрещена политикой страницы
    }
  });
  return () => {
    offStatus();
    offFeedback();
    document.removeEventListener('visibilitychange', onVisible);
    keepAwake(false);
  };
}
