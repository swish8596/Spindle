// Единственный звуковой движок приложения: сцена шлёт ему события, туннель читает фазу доли.
import { createAudioEngine } from './engine';

export const audio = createAudioEngine();
