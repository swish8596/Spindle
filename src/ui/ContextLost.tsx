// Сообщение о потере WebGL-контекста: игра на паузе, пока браузер не вернёт графику.
import { useGame } from '../game/store';
import { useT } from './settingsStore';

export function ContextLost() {
  const t = useT();
  const lost = useGame((s) => s.contextLost);
  if (!lost) return null;
  return (
    <div className="center">
      <div className="panel fade-in" role="alert">
        <p>{t('contextLost')}</p>
      </div>
    </div>
  );
}

/** Экран вместо игры, если WebGL 2 нет вовсе */
export function NoWebGL() {
  const t = useT();
  return (
    <div id="ui">
      <div className="screen" role="alert">
        <h1 className="title">SPINDLE</h1>
        <h2 className="panel-title">{t('noWebglTitle')}</h2>
        <p className="tagline">{t('noWebglText')}</p>
      </div>
    </div>
  );
}
