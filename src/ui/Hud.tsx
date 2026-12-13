// Временный HUD: счёт, комбо и множитель.
// TODO(этап 9): заменить финальным интерфейсом.
import { useGame } from '../game/store';
import { ICE } from '../scene/palettes';
import { overlay } from './overlay';

export function Hud() {
  const status = useGame((s) => s.status);
  const score = useGame((s) => s.score);
  const combo = useGame((s) => s.combo);
  const multiplier = useGame((s) => s.multiplier);
  if (status !== 'running') return null;
  return (
    <div style={{ ...overlay, justifyContent: 'flex-start', paddingTop: 16 }}>
      <div style={{ fontSize: 32, fontWeight: 700 }}>{score}</div>
      {combo > 0 && (
        <div style={{ color: ICE.accent }}>
          комбо {combo} · ×{multiplier}
        </div>
      )}
    </div>
  );
}
