// Скрытая для глаз aria-live область: счёт и баннеры зон для экранного диктора.
// Обновляется не чаще раза в LIVE_REGION_INTERVAL_MS; смена зоны важнее счёта.
import { useEffect, useRef } from 'react';
import { runScore } from '../game/run';
import { feedbackBus } from '../platform/bus';
import { LIVE_REGION_INTERVAL_MS } from './constants';
import { live } from './live';
import { useSettings } from './settingsStore';
import { resolveLang, t } from './strings';

export function LiveRegion() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lang = () => resolveLang(useSettings.getState().settings.language, navigator.language);
    let zone: string | null = null;
    let lastScore = -1;
    const off = feedbackBus.on((f) => {
      if (typeof f !== 'string' && f.kind === 'zone')
        zone = t('zoneBanner', lang(), { n: f.index + 1, name: f.name.toUpperCase() });
    });
    const id = setInterval(() => {
      const r = live.run;
      let message = zone;
      zone = null;
      if (!message && r?.status === 'running') {
        const score = Math.floor(runScore(r));
        if (score !== lastScore) message = `${t('score', lang())}: ${(lastScore = score)}`;
      }
      if (message && el.current) el.current.textContent = message;
    }, LIVE_REGION_INTERVAL_MS);
    return () => {
      off();
      clearInterval(id);
    };
  }, []);

  return <div ref={el} className="sr-only" aria-live="polite" aria-atomic="true" />;
}
