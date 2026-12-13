// Стартовый экран: название, подсказки управления по типу устройства, рекорд.
import { useMemo } from 'react';
import { useGame } from '../game/store';
import { isTouchDevice } from '../platform/device';
import { useT } from './settingsStore';
import { SettingsButton } from './Settings';

export function StartScreen() {
  const t = useT();
  const status = useGame((s) => s.status);
  const best = useGame((s) => s.best);
  const touch = useMemo(isTouchDevice, []);
  if (status !== 'ready') return null;
  return (
    <div className="screen fade-in">
      <SettingsButton variant="icon" />
      <h1 className="title">SPINDLE</h1>
      <p className="tagline">{t('tagline')}</p>
      {touch ? (
        <ul className="controls">
          <li>
            <span className="gesture gesture-drag" aria-hidden="true" />
            {t('controlsDrag')}
          </li>
          <li>
            <span className="gesture gesture-up" aria-hidden="true" />
            {t('controlsSwipe')}
          </li>
        </ul>
      ) : (
        <ul className="controls">
          <li>
            <kbd>←</kbd>
            <kbd>→</kbd>
            {t('controlsRotate')}
          </li>
          <li>
            <kbd className="key-wide">Space</kbd>
            {t('controlsJump')}
          </li>
        </ul>
      )}
      <p className="tip">{t('tipNearMiss')}</p>
      <p className="blink">{t(touch ? 'pressToStartTouch' : 'pressToStart')}</p>
      {best > 0 && (
        <p className="best-line">
          {t('best')} <b>{best}</b>
        </p>
      )}
    </div>
  );
}
