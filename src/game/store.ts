// zustand-стор интерфейса: статус забега, счёт, комбо, рекорд.
// Обновляется только при смене целой части счёта, combo или статуса, а не каждый кадр.
import { create } from 'zustand';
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
}

export function createGameStore() {
  return create<GameStore>()((set, get) => ({
    status: 'ready',
    score: 0,
    combo: 0,
    multiplier: 1,
    best: 0,
    newBest: false,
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
  }));
}

export const useGame = createGameStore();
