import { GameCanvas } from './scene/GameCanvas';
import { GameOver } from './ui/GameOver';
import { Hud } from './ui/Hud';
import { Pause } from './ui/Pause';
import { StartScreen } from './ui/StartScreen';
import './ui/ui.css';

export function App() {
  return (
    <>
      <GameCanvas />
      <div id="ui">
        <Hud />
        <StartScreen />
        <GameOver />
        <Pause />
      </div>
    </>
  );
}
