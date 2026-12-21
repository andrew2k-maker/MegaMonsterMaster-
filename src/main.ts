import { createGame } from './game/createGame';
import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
const status = document.querySelector<HTMLElement>('#boot-status');
const startButton = document.querySelector<HTMLButtonElement>('#start-button');

if (!canvas) throw new Error('Game canvas #game-canvas fehlt.');

async function boot() {
  try {
    const game = await createGame(canvas);
    if (status) status.textContent = 'Bereit – viel Spaß beim Erkunden!';
    startButton?.addEventListener('click', () => {
      document.querySelector<HTMLElement>('#boot-screen')?.classList.add('hidden');
      game.start();
    });
  } catch (error) {
    console.error(error);
    if (status) status.textContent = 'Start fehlgeschlagen. Details stehen in der Browser-Konsole.';
  }
}

void boot();