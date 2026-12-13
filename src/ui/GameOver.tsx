// Временный экран окончания забега: счёт, рекорд и подсказка про рестарт.
// TODO(этап 9): заменить финальным интерфейсом.
import { useGame } from '../game/store';
import { ICE } from '../scene/palettes';
import { overlay } from './overlay';
import { ThemePicker } from './ThemePicker';

export function GameOver() {
  const status = useGame((s) => s.status);
  const score = useGame((s) => s.score);
  const best = useGame((s) => s.best);
  const newBest = useGame((s) => s.newBest);
  if (status !== 'dead') return null;
  return (
    <div style={overlay}>
      <div style={{ fontSize: 48, fontWeight: 700 }}>{score}</div>
      {newBest ? (
        <div style={{ color: ICE.accent, fontWeight: 700 }}>Новый рекорд!</div>
      ) : (
        <div>Рекорд: {best}</div>
      )}
      <div style={{ opacity: 0.7 }}>R, пробел или тап — заново</div>
      <ThemePicker />
    </div>
  );
}
