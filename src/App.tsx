import { useEffect } from 'react';
import { GameCanvas } from './scene/GameCanvas';
import { GameOver } from './ui/GameOver';
import { Hud } from './ui/Hud';
import { Pause } from './ui/Pause';
import { Popups } from './ui/Popups';
import { Settings } from './ui/Settings';
import { bindSettings } from './ui/settingsStore';
import { StartScreen } from './ui/StartScreen';
import './ui/ui.css';

export function App() {
  useEffect(bindSettings, []);
  return (
    <>
      <GameCanvas />
      <div id="ui">
        <Hud />
        <Popups />
        <StartScreen />
        <GameOver />
        <Pause />
        <Settings />
      </div>
    </>
  );
}
