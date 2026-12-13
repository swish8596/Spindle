// Всплывающие тексты проходов и баннер зоны. Пул из POPUP_POOL элементов переиспользуется по кругу,
// текст и анимация меняются напрямую в DOM по событиям feedbackBus, без перерисовки React.
import { useEffect, useRef } from 'react';
import { FLIP_THROUGH_POINTS, RING_BASE_POINTS } from '../game/constants';
import { multiplier, type Feedback } from '../game/scoring';
import { feedbackBus } from '../platform/bus';
import { POPUP_MS, POPUP_POOL, ZONE_BANNER_MS } from './constants';
import { live } from './live';
import { useSettings } from './settingsStore';
import { resolveLang, t } from './strings';

const SLOTS = Array.from({ length: POPUP_POOL }, (_, i) => i);

/** Перезапуск CSS-анимации на том же элементе */
function replay(el: HTMLElement): void {
  el.classList.remove('show');
  // чтение размера фиксирует снятие класса, иначе браузер не начнёт анимацию заново
  el.getBoundingClientRect();
  el.classList.add('show');
}

export function Popups() {
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const banner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let next = 0;
    return feedbackBus.on((f: Feedback) => {
      const lang = resolveLang(useSettings.getState().settings.language, navigator.language);
      if (typeof f !== 'string') {
        if (f.kind !== 'zone' || !banner.current) return;
        banner.current.textContent = t('zoneBanner', lang, {
          n: f.index + 1,
          name: f.name.toUpperCase(),
        });
        replay(banner.current);
        return;
      }
      // combo уже обновлён: feedback рассылается после записи забега
      const m = multiplier(live.run?.combo ?? 0);
      let text: string;
      if (f === 'near-miss') text = `${t('nearMiss', lang)} +${Math.round(RING_BASE_POINTS * m)}`;
      else if (f === 'flip-through')
        text = `${t('flip', lang)} +${Math.round(FLIP_THROUGH_POINTS * m)}`;
      else if (f === 'combo-break') text = `✕ ${t('comboLost', lang)}`;
      else return;
      const el = slots.current[next];
      next = (next + 1) % POPUP_POOL;
      if (!el) return;
      el.textContent = text;
      el.dataset.kind = f;
      replay(el);
    });
  }, []);

  return (
    <div
      className="popups"
      style={{ '--popup-ms': `${POPUP_MS}ms`, '--banner-ms': `${ZONE_BANNER_MS}ms` } as never}
    >
      <div ref={banner} className="zone-banner" />
      {SLOTS.map((i) => (
        <div
          key={i}
          ref={(el) => void (slots.current[i] = el)}
          className="popup"
          style={{ '--slot': i } as never}
        />
      ))}
    </div>
  );
}
