import { GameCanvas } from './scene/GameCanvas';
import { GameOver } from './ui/GameOver';
import { Hud } from './ui/Hud';
import { StartScreen } from './ui/StartScreen';

export function App() {
  return (
    <>
      <GameCanvas />
      <Hud />
      <StartScreen />
      <GameOver />
    </>
  );
}
