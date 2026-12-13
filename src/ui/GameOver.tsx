// Экран смерти: появляется через GAME_OVER_DELAY_MS в нижней трети, чтобы не закрыть эффект удара.
import { useEffect, useRef, useState } from 'react';
import { zoneAt } from '../game/difficulty';
import { useGame } from '../game/store';
import { isTouchDevice, prefersReducedMotion } from '../platform/device';
import { GAME_OVER_DELAY_MS, SCORE_COUNT_MS } from './constants';
import { live } from './live';
import { useLang, useT } from './settingsStore';
import { formatShareText, type RunStats } from './strings';

export function GameOver() {
  const status = useGame((s) => s.status);
  // новый экземпляр на каждую смерть: задержка и статистика начинаются заново
  return status === 'dead' ? <Delayed /> : null;
}

function Delayed() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setVisible(true), GAME_OVER_DELAY_MS);
    return () => clearTimeout(id);
  }, []);
  return visible ? <Panel /> : null;
}

function statsOf(score: number): RunStats {
  const r = live.run;
  const distance = r?.world.distance ?? 0;
  const zone = zoneAt(distance);
  return {
    score,
    distance: Math.floor(distance),
    bestCombo: r?.bestComboInRun ?? 0,
    nearMisses: r?.nearMisses ?? 0,
    flipThroughs: r?.flipThroughs ?? 0,
    zone: zone.index + 1,
    zoneName: zone.name,
  };
}

function Panel() {
  const t = useT();
  const lang = useLang();
  const score = useGame((s) => s.score);
  const best = useGame((s) => s.best);
  const newBest = useGame((s) => s.newBest);
  const [stats] = useState(() => statsOf(score));
  const [copyMsg, setCopyMsg] = useState('');
  const scoreEl = useRef<HTMLSpanElement>(null);

  // набор счёта от 0 с замедлением к концу; при уменьшенной анимации сразу итог
  useEffect(() => {
    if (prefersReducedMotion()) {
      if (scoreEl.current) scoreEl.current.textContent = String(stats.score);
      return;
    }
    const start = performance.now();
    let id = 0;
    const frame = (now: number) => {
      const k = Math.min(1, (now - start) / SCORE_COUNT_MS);
      if (scoreEl.current)
        scoreEl.current.textContent = String(Math.round(stats.score * (1 - (1 - k) ** 3)));
      if (k < 1) id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [stats.score]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatShareText(stats, lang));
      setCopyMsg(t('copied'));
    } catch {
      // нет доступа к буферу: http без localhost, запрет браузера, старый браузер
      setCopyMsg(t('copyFailed'));
    }
  };

  return (
    <div className="gameover">
      <div className="panel fade-in gameover-panel">
        <div className="gameover-head">
          <div>
            <div className="hud-label">{t('score')}</div>
            <span ref={scoreEl} className="gameover-score">
              0
            </span>
          </div>
          <div className="gameover-best">
            {newBest ? (
              <span className="badge">★ {t('newBest')}</span>
            ) : (
              <>
                <div className="hud-label">{t('best')}</div>
                <b>{best}</b>
              </>
            )}
          </div>
        </div>
        <dl className="stats">
          <div>
            <dt>{t('distance')}</dt>
            <dd>
              {stats.distance} {t('meters')}
            </dd>
          </div>
          <div>
            <dt>{t('maxCombo')}</dt>
            <dd>{stats.bestCombo}</dd>
          </div>
          <div>
            <dt>{t('nearMisses')}</dt>
            <dd>{stats.nearMisses}</dd>
          </div>
          <div>
            <dt>{t('flipThroughs')}</dt>
            <dd>{stats.flipThroughs}</dd>
          </div>
          <div>
            <dt>{t('zoneReached')}</dt>
            <dd>
              {stats.zone} · {stats.zoneName.toUpperCase()}
            </dd>
          </div>
        </dl>
        {/* панель появляется позже DEATH_RESTART_DELAY, так что рестарт к этому моменту уже доступен */}
        <p className="hint">{t(isTouchDevice() ? 'restartHintTouch' : 'restartHint')}</p>
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={useGame.getState().restart}>
            {t('playAgain')}
          </button>
          <button
            type="button"
            className="btn"
            onClick={(e) => {
              // после клика мышью фокус не нужен: иначе пробел снова скопирует вместо рестарта
              if (e.detail > 0) e.currentTarget.blur();
              void copy();
            }}
          >
            {t('copyResult')}
          </button>
        </div>
        <p className="copy-msg" role="status">
          {copyMsg}
        </p>
      </div>
    </div>
  );
}
