// Текущий забег для DOM-обновлений интерфейса в requestAnimationFrame, без перерисовки React.
// Пишет его только useSimulation, интерфейс только читает.
import type { RunState } from '../game/run';

export const live: { run: RunState | null } = { run: null };
