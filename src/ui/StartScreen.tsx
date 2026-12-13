// Временный стартовый экран: название и подсказка управления.
// TODO(этап 9): заменить финальным интерфейсом.
import { useGame } from '../game/store';
import { overlay } from './overlay';
import { ThemePicker } from './ThemePicker';

export function StartScreen() {
  const status = useGame((s) => s.status);
  if (status !== 'ready') return null;
  return (
    <div style={overlay}>
      <div style={{ fontSize: 48, fontWeight: 800, letterSpacing: 8 }}>SPINDLE</div>
      <div>← → или A D — вращение, пробел, ↑ или W — прыжок через центр</div>
      <div>На телефоне: веди пальцем, свайп вверх или второй палец — прыжок</div>
      <div style={{ opacity: 0.7 }}>Нажми любую клавишу или коснись экрана</div>
      <ThemePicker />
    </div>
  );
}
