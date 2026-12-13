// HUD во время бега. Дистанция, счёт и кольцо перезарядки прыжка меняются каждый кадр,
// поэтому пишутся в DOM напрямую из requestAnimationFrame; combo и рекорд берутся из стора.
import { useEffect, useRef } from 'react';
import { COMBO_MAX, FLIP_COOLDOWN } from '../game/constants';
import { canFlip } from '../game/player';
import { runScore } from '../game/run';
import { useGame } from '../game/store';
import { live } from './live';
import { useT } from './settingsStore';

const DOTS = Array.from({ length: COMBO_MAX }, (_, i) => i);

export function Hud() {
  const t = useT();
  const status = useGame((s) => s.status);
  const combo = useGame((s) => s.combo);
  const multiplier = useGame((s) => s.multiplier);
  const best = useGame((s) => s.best);
  const distanceEl = useRef<HTMLSpanElement>(null);
  const scoreEl = useRef<HTMLSpanElement>(null);
  const ringEl = useRef<HTMLDivElement>(null);
  const bestEl = useRef<HTMLDivElement>(null);
  const bestValueEl = useRef<HTMLSpanElement>(null);
  const bestLabelEl = useRef<HTMLSpanElement>(null);
  const running = status === 'running';
  const newBestLabel = t('newBest');

  useEffect(() => {
    if (!running) return;
    let id = 0;
    let distance = -1;
    let score = -1;
    let progress = -1;
    let ready: boolean | null = null;
    let beaten = false;
    const frame = () => {
      id = requestAnimationFrame(frame);
      const r = live.run;
      if (!r) return;
      // пишем в DOM только изменившееся
      const d = Math.floor(r.world.distance);
      if (d !== distance && distanceEl.current)
        distanceEl.current.textContent = String((distance = d));
      const s = Math.floor(runScore(r));
      if (s !== score && scoreEl.current) scoreEl.current.textContent = String((score = s));
      // рекорд побит прямо в забеге: рекорд растёт вместе со счётом, подпись меняется (не только цвет)
      if (best > 0 && s > best && bestValueEl.current) {
        bestValueEl.current.textContent = String(s);
        if (!beaten && bestEl.current && bestLabelEl.current) {
          beaten = true;
          bestEl.current.classList.add('beaten');
          bestLabelEl.current.textContent = newBestLabel;
        }
      }
      const p = r.world.player;
      const now = p.flip ? 0 : Math.round((1 - p.flipCooldown / FLIP_COOLDOWN) * 100) / 100;
      const ring = ringEl.current;
      if (!ring) return;
      if (now !== progress) ring.style.setProperty('--p', String((progress = now)));
      const can = canFlip(p);
      if (can !== ready) ring.classList.toggle('ready', (ready = can));
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [running, best, newBestLabel]);

  if (!running) return null;
  return (
    <div className="hud">
      <div className="hud-left">
        <div className="hud-stat">
          <span className="hud-label">{t('distance')}</span>
          <span>
            <span ref={distanceEl}>0</span> {t('meters')}
          </span>
        </div>
        <div className="hud-stat hud-score">
          <span className="hud-label">{t('score')}</span>
          <span ref={scoreEl}>0</span>
        </div>
      </div>
      <div className="hud-center">
        <div className="hud-mult" data-active={combo > 0}>
          ×{multiplier.toFixed(2).replace(/\.?0+$/, '')}
        </div>
        <div
          className="combo-dots"
          role="img"
          aria-label={t('combo', { n: combo, max: COMBO_MAX })}
        >
          {DOTS.map((i) => (
            <span key={i} className={i < combo ? 'dot on' : 'dot'} />
          ))}
        </div>
      </div>
      <div ref={bestEl} className="hud-right hud-stat">
        <span ref={bestLabelEl} className="hud-label">
          {t('best')}
        </span>
        <span ref={bestValueEl}>{best}</span>
      </div>
      <div ref={ringEl} className="jump-ring" title={t('jumpReady')} aria-hidden="true">
        <span>↑</span>
      </div>
    </div>
  );
}
