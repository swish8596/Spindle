// Временная заглушка игрока: яркий куб на дне трубы в z = 0, вне вращающейся группы.
import { PLAYER_STUB_SIZE, TUBE_RADIUS } from '../game/constants';
import type { Palette } from './palettes';

export function Player({ palette }: { palette: Palette }) {
  return (
    <mesh position={[0, -TUBE_RADIUS + PLAYER_STUB_SIZE / 2, 0]}>
      <boxGeometry args={[PLAYER_STUB_SIZE, PLAYER_STUB_SIZE, PLAYER_STUB_SIZE]} />
      <meshBasicMaterial color={palette.accent} />
    </mesh>
  );
}
