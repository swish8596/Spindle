// Управление с клавиатуры: стрелки и A/D — ось вращения, пробел, ArrowUp и W — прыжок.

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const FLIP = new Set(['Space', 'ArrowUp', 'KeyW']);
// не засчитываются как «любая клавиша» для старта и рестарта: звук, окна, навигация по интерфейсу
const NOT_PRESS = new Set([
  'KeyM',
  'Escape',
  'Tab',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
]);
const BUTTON_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);
// не даём им прокручивать страницу и двигать ползунок debug-панели
const PREVENT = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

/** Состояние клавиатуры: flip и press взводятся на keydown и сбрасываются в readInput и readPress */
export const keyboard = { axis: 0, flip: false, press: false };

/** Подписывается на клавиатуру; возвращает отписку */
export function bindKeyboard(): () => void {
  const pressed = new Set<string>();
  const update = () => {
    const left = [...LEFT].some((k) => pressed.has(k));
    const right = [...RIGHT].some((k) => pressed.has(k));
    keyboard.axis = (right ? 1 : 0) - (left ? 1 : 0);
  };
  const onDown = (e: KeyboardEvent) => {
    // ползунок и список интерфейса забирают все клавиши, кнопка в фокусе — только свои Space и Enter
    const t = e.target;
    if (t instanceof HTMLInputElement || t instanceof HTMLSelectElement) return;
    if (t instanceof HTMLButtonElement && BUTTON_KEYS.has(e.code)) return;
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat && !NOT_PRESS.has(e.code)) keyboard.press = true;
    if (FLIP.has(e.code) && !e.repeat) keyboard.flip = true;
    if (LEFT.has(e.code) || RIGHT.has(e.code)) {
      pressed.add(e.code);
      update();
    }
  };
  const onUp = (e: KeyboardEvent) => {
    pressed.delete(e.code);
    update();
  };
  // отпущенные вне окна клавиши иначе «залипнут»
  const reset = () => {
    pressed.clear();
    keyboard.flip = false;
    keyboard.press = false;
    update();
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  return () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', reset);
    document.removeEventListener('visibilitychange', reset);
    reset();
  };
}
