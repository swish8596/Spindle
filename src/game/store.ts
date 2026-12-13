// zustand-стор интерфейса: статус забега, счёт, комбо, рекорд.
// Обновляется только при смене целой части счёта, combo или статуса, а не каждый кадр.
import { create } from 'zustand';
import { PLAYING, pause, requestResume, type PauseState } from './pause';
import type { RunStatus } from './run';
import { multiplier } from './scoring';

export interface GameSnapshot {
  status: RunStatus;
  score: number;
  combo: number;
}

export interface GameStore extends GameSnapshot {
  multiplier: number;
  best: number;
  /** Счёт последнего забега побил рекорд */
  newBest: boolean;
  sync(snapshot: GameSnapshot): void;
  /** Рекорд, загруженный из хранилища */
  setBest(n: number): void;
  pause: PauseState;
  /** Браузер отобрал WebGL-контекст: игра на паузе, продолжить нельзя до восстановления */
  contextLost: boolean;
  setContextLost(lost: boolean): void;
  /** Команда интерфейса игровому циклу; цикл выполняет её в ближайшем кадре и сбрасывает */
  command: 'menu' | 'restart' | null;
  /** Пауза; только во время бега */
  pauseGame(): void;
  /** Из паузы — обратный отсчёт */
  resumeGame(): void;
  /** Новый забег в состоянии ready */
  exitToMenu(): void;
  /** Кнопка «Ещё раз»: то же, что нажатие после смерти */
  restart(): void;
}

export function createGameStore() {
  return create<GameStore>()((set, get) => ({
    status: 'ready',
    score: 0,
    combo: 0,
    multiplier: 1,
    best: 0,
    newBest: false,
    pause: PLAYING,
    contextLost: false,
    command: null,
    sync({ status, score: raw, combo }) {
      const cur = get();
      const score = Math.floor(raw);
      if (score === cur.score && combo === cur.combo && status === cur.status) return;
      // рекорд проверяется один раз, в момент смерти
      const died = status === 'dead' && cur.status !== 'dead';
      const newBest = status === 'dead' && (cur.newBest || (died && score > cur.best));
      set({
        status,
        score,
        combo,
        multiplier: multiplier(combo),
        best: newBest ? Math.max(cur.best, score) : cur.best,
        newBest,
      });
    },
    setBest(best) {
      set({ best });
    },
    pauseGame() {
      const { status, pause: p } = get();
      if (status === 'running') set({ pause: pause(p) });
    },
    resumeGame() {
      if (get().contextLost) return;
      set({ pause: requestResume(get().pause) });
    },
    setContextLost(lost) {
      if (lost === get().contextLost) return;
      set({ contextLost: lost });
      // потеря ставит паузу, восстановление запускает обычный отсчёт
      if (lost) get().pauseGame();
      else get().resumeGame();
    },
    exitToMenu() {
      set({ pause: PLAYING, command: 'menu' });
    },
    restart() {
      set({ command: 'restart' });
    },
  }));
}

export const useGame = createGameStore();
