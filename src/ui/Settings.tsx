// Окно настроек: любое изменение сразу сохраняется и применяется (см. bindSettings).
import { useEffect, useState } from 'react';
import { TOUCH_SENSITIVITY_MAX, TOUCH_SENSITIVITY_MIN } from '../game/constants';
import { useGame } from '../game/store';
import type { Settings as SettingsValues } from '../platform/settings';
import { createStorage } from '../platform/storage';
import { useSettings, useT } from './settingsStore';
import { ThemePicker } from './ThemePicker';

const storage = createStorage();

/** Кнопка открытия настроек; variant 'icon' — круглая шестерёнка в углу */
export function SettingsButton({ variant }: { variant: 'icon' | 'text' }) {
  const t = useT();
  const open = () => useSettings.getState().setOpen(true);
  return variant === 'icon' ? (
    <button type="button" className="icon-btn corner-btn" aria-label={t('settings')} onClick={open}>
      <span aria-hidden="true">⚙</span>
    </button>
  ) : (
    <button type="button" className="btn" onClick={open}>
      {t('settings')}
    </button>
  );
}

export function Settings() {
  const open = useSettings((s) => s.open);
  return open ? <Dialog /> : null;
}

function Dialog() {
  const t = useT();
  const s = useSettings((st) => st.settings);
  const update = useSettings((st) => st.update);
  const close = () => useSettings.getState().setOpen(false);
  const [resetStep, setResetStep] = useState<'idle' | 'confirm' | 'done'>('idle');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useSettings.getState().setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const resetBest = () => {
    storage.saveBest(0);
    useGame.getState().setBest(0);
    setResetStep('done');
  };

  const select = <K extends 'quality' | 'reducedMotion' | 'language'>(
    key: K,
    label: string,
    options: [SettingsValues[K], string][],
  ) => (
    <div className="field">
      <label htmlFor={`set-${key}`}>{label}</label>
      <select
        id={`set-${key}`}
        value={s[key]}
        onChange={(e) => update({ [key]: e.target.value } as Partial<SettingsValues>)}
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div
        className="panel modal fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="modal-head">
          <h2 id="settings-title" className="panel-title">
            {t('settings')}
          </h2>
          <button type="button" className="icon-btn" aria-label={t('close')} onClick={close}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="field">
          <label htmlFor="set-volume">
            {t('volume')} <output htmlFor="set-volume">{Math.round(s.volume * 100)}%</output>
          </label>
          <input
            id="set-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.volume}
            autoFocus
            onChange={(e) => update({ volume: Number(e.target.value) })}
          />
        </div>

        <label className="field field-row">
          <span>{t('sound')}</span>
          <span className="switch">
            <input
              type="checkbox"
              role="switch"
              checked={!s.muted}
              onChange={(e) => update({ muted: !e.target.checked })}
            />
            <span aria-hidden="true">{s.muted ? t('off') : t('on')}</span>
          </span>
        </label>

        {select('quality', t('quality'), [
          ['auto', t('qualityAuto')],
          ['high', t('qualityHigh')],
          ['medium', t('qualityMedium')],
          ['low', t('qualityLow')],
        ])}
        {select('reducedMotion', t('reducedMotion'), [
          ['auto', t('reducedMotionAuto')],
          ['on', t('on')],
        ])}

        <div className="field">
          <label htmlFor="set-touch">
            {t('touchSensitivity')}{' '}
            <output htmlFor="set-touch">×{s.touchSensitivity.toFixed(1)}</output>
          </label>
          <input
            id="set-touch"
            type="range"
            min={TOUCH_SENSITIVITY_MIN}
            max={TOUCH_SENSITIVITY_MAX}
            step={0.1}
            value={s.touchSensitivity}
            onChange={(e) => update({ touchSensitivity: Number(e.target.value) })}
          />
        </div>

        {select('language', t('language'), [
          ['auto', t('languageAuto')],
          ['ru', 'Русский'],
          ['en', 'English'],
        ])}

        <div className="field">
          <span>{t('theme')}</span>
          <ThemePicker />
        </div>

        <div className="field danger-zone">
          {resetStep === 'confirm' ? (
            <>
              <p role="alert">{t('resetBestConfirm')}</p>
              <div className="row">
                <button type="button" className="btn btn-danger" onClick={resetBest}>
                  {t('confirm')}
                </button>
                <button
                  type="button"
                  className="btn"
                  autoFocus
                  onClick={() => setResetStep('idle')}
                >
                  {t('cancel')}
                </button>
              </div>
            </>
          ) : resetStep === 'done' ? (
            <p role="status">✓ {t('bestReset')}</p>
          ) : (
            <button type="button" className="btn" onClick={() => setResetStep('confirm')}>
              {t('resetBest')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
