import { createGame } from './game/createGame';
import './style.css';

const canvasElement = document.querySelector<HTMLCanvasElement>('#game-canvas');
const status = document.querySelector<HTMLElement>('#boot-status');
if (!canvasElement) throw new Error('Game canvas #game-canvas fehlt.');
const canvas: HTMLCanvasElement = canvasElement;

async function boot() {
  try {
    const game = await createGame(canvas);
    if (status) status.textContent = 'Bereit – viel Spaß beim Erkunden!';
    // The game runtime handles profile validation and opening the world.
    void game;
  } catch (error) {
    console.error(error);
    if (status) status.textContent = 'Start fehlgeschlagen. Details stehen in der Browser-Konsole.';
  }
}

void boot();