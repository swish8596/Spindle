// Управление с клавиатуры.
// временно, будет расширено в этапе 3: сейчас только ось вращения, без прыжка и паузы.
import type { PlayerInput } from '../game/types';

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);

/** Подписывает ввод на клавиатуру и пишет ось -1, 0 или 1 в input.axis; возвращает отписку */
export function bindKeyboard(input: PlayerInput): () => void {
  const pressed = new Set<string>();
  const update = () => {
    const left = [...LEFT].some((k) => pressed.has(k));
    const right = [...RIGHT].some((k) => pressed.has(k));
    input.axis = (right ? 1 : 0) - (left ? 1 : 0);
  };
  const onDown = (e: KeyboardEvent) => {
    if (!LEFT.has(e.code) && !RIGHT.has(e.code)) return;
    // не даём стрелкам прокручивать страницу и двигать ползунок debug-панели
    e.preventDefault();
    pressed.add(e.code);
    update();
  };
  const onUp = (e: KeyboardEvent) => {
    pressed.delete(e.code);
    update();
  };
  // отпущенные вне окна клавиши иначе «залипнут»
  const onBlur = () => {
    pressed.clear();
    update();
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);
  return () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', onBlur);
    input.axis = 0;
  };
}
