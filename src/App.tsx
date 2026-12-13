import { Profiler, useEffect } from 'react';
import { countCommit, isBench } from './platform/bench';
import { hasWebGL2 } from './platform/device';
import { bindMobile } from './platform/mobile';
import { GameCanvas } from './scene/GameCanvas';
import { ContextLost, NoWebGL } from './ui/ContextLost';
import { GameOver } from './ui/GameOver';
import { Hud } from './ui/Hud';
import { LiveRegion } from './ui/LiveRegion';
import { Pause } from './ui/Pause';
import { Popups } from './ui/Popups';
import { Settings } from './ui/Settings';
import { bindSettings } from './ui/settingsStore';
import { StartScreen } from './ui/StartScreen';
import './ui/ui.css';

const bench = isBench(window.location.search);
const debug = new URLSearchParams(window.location.search).has('debug');
const webgl = hasWebGL2();

export function App() {
  useEffect(bindSettings, []);
  useEffect(bindMobile, []);
  if (!webgl) return <NoWebGL />;
  // в замере только сцена и панель результатов: без оверлеев и без паузы по уходу фокуса
  if (bench) return <GameCanvas />;
  const app = (
    <>
      <GameCanvas />
      <div id="ui">
        <Hud />
        <Popups />
        <LiveRegion />
        <StartScreen />
        <GameOver />
        <Pause />
        <ContextLost />
        <Settings />
      </div>
    </>
  );
  // в ?debug считаем коммиты React интерфейса: во время забега их почти не должно быть
  return debug ? (
    <Profiler id="ui" onRender={countCommit}>
      {app}
    </Profiler>
  ) : (
    app
  );
}
