// Пауза: кнопка в углу во время бега, панель с действиями и обратный отсчёт 3, 2, 1.
// Пауза включается по Esc, P, кнопке, а также при уходе со вкладки и потере фокуса окна.
import { useEffect, useRef } from 'react';
import { useGame } from '../game/store';
import { SettingsButton } from './Settings';
import { useSettings, useT } from './settingsStore';
import { useDialog } from './useDialog';

const PAUSE_KEYS = new Set(['Escape', 'KeyP']);

function usePauseTriggers(): void {
  useEffect(() => {
    const game = useGame.getState;
    const onKey = (e: KeyboardEvent) => {
      // открытые настройки закрываются своим Esc, пауза при этом не меняется
      if (!PAUSE_KEYS.has(e.code) || e.repeat || useSettings.getState().open) return;
      if (game().pause.mode === 'paused') game().resumeGame();
      else game().pauseGame();
    };
    const onHide = () => {
      if (document.hidden) game().pauseGame();
    };
    const onBlur = () => game().pauseGame();
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
}

export function Pause() {
  usePauseTriggers();
  const t = useT();
  const status = useGame((s) => s.status);
  const mode = useGame((s) => s.pause.mode);
  const count = useGame((s) => Math.ceil(s.pause.countdown));
  const contextLost = useGame((s) => s.contextLost);
  const { pauseGame } = useGame.getState();
  // при потере графики вместо панели паузы сообщение ContextLost
  if (status !== 'running' || contextLost) return null;

  if (mode === 'play')
    return (
      <button type="button" className="pause-btn" aria-label={t('pause')} onClick={pauseGame} />
    );

  if (mode === 'resuming')
    return (
      <div className="center">
        {/* key перезапускает анимацию на каждой цифре */}
        <div key={count} className="countdown" role="timer" aria-live="assertive">
          {count}
        </div>
      </div>
    );

  return <PausePanel />;
}

function PausePanel() {
  const t = useT();
  const { resumeGame, exitToMenu } = useGame.getState();
  const panel = useRef<HTMLDivElement>(null);
  // Esc здесь обрабатывает usePauseTriggers: он запускает отсчёт
  useDialog(panel);
  return (
    <div className="center">
      <div
        ref={panel}
        className="panel fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
      >
        <h2 id="pause-title" className="panel-title">
          {t('pause')}
        </h2>
        <div className="stack">
          <button type="button" className="btn btn-primary" data-autofocus onClick={resumeGame}>
            {t('resume')}
          </button>
          <SettingsButton variant="text" />
          <button type="button" className="btn" onClick={exitToMenu}>
            {t('exitToMenu')}
          </button>
        </div>
      </div>
    </div>
  );
}
