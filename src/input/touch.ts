// Сенсорное управление: первый палец тянет влево-вправо, свайп вверх или второй палец — прыжок.
import { TOUCH_ANCHOR_RANGES, TOUCH_SENSITIVITY } from '../game/constants';
import { isFlipSwipe, touchAxis, touchRange } from './gestures';

/** Состояние тача: flip взводится жестом, press — любым касанием или кликом; сбрасываются при чтении */
export const touch = { axis: 0, flip: false, press: false };

/** Множитель чувствительности из настроек игрока; меняется на лету */
export const touchSettings = { sensitivity: TOUCH_SENSITIVITY };

/** Подписывает элемент на Pointer Events; возвращает отписку */
export function bindTouch(el: HTMLElement): () => void {
  let steerId: number | null = null;
  let anchorX = 0;
  let downX = 0;
  let downY = 0;
  let downT = 0;
  let swiped = false;

  const onDown = (e: PointerEvent) => {
    touch.press = true;
    // мышью не управляем: иначе клик по debug-панели начнёт вращение
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    if (steerId !== null) {
      touch.flip = true;
      return;
    }
    steerId = e.pointerId;
    anchorX = downX = e.clientX;
    downY = e.clientY;
    downT = e.timeStamp;
    swiped = false;
    // последним: захват может бросить исключение, состояние касания к этому моменту уже записано
    el.setPointerCapture(e.pointerId);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== steerId) return;
    // якорь тянется за пальцем, чтобы обратный поворот срабатывал сразу
    const maxOffset =
      TOUCH_ANCHOR_RANGES * touchRange(window.innerWidth, touchSettings.sensitivity);
    const offset = e.clientX - anchorX;
    if (Math.abs(offset) > maxOffset) anchorX = e.clientX - Math.sign(offset) * maxOffset;
    touch.axis = touchAxis(anchorX, e.clientX, window.innerWidth, touchSettings.sensitivity);
    if (!swiped && isFlipSwipe(e.clientX - downX, e.clientY - downY, e.timeStamp - downT)) {
      swiped = true;
      touch.flip = true;
    }
  };

  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== steerId) return;
    steerId = null;
    touch.axis = 0;
  };

  // iOS 26 показывает лупу при удержании пальца даже с user-select: none и touch-action: none;
  // отмена touchstart/touchmove её глушит, Pointer Events при этом приходят как обычно
  const onTouch = (e: TouchEvent) => e.preventDefault();

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('touchstart', onTouch, { passive: false });
  el.addEventListener('touchmove', onTouch, { passive: false });
  return () => {
    el.removeEventListener('touchstart', onTouch);
    el.removeEventListener('touchmove', onTouch);
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    steerId = null;
    touch.axis = 0;
    touch.flip = false;
    touch.press = false;
  };
}
