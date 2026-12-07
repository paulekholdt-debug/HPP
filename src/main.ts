import { loadAtlas } from "./draw";
import { Game } from "./game";

const canvas = document.querySelector<HTMLCanvasElement>("#game")!;

loadAtlas(`${import.meta.env.BASE_URL}assets/urban.png`)
  .then(() => {
    const game = new Game(canvas);
    game.start();
    // In development, `game` in the browser console lets you step the game by hand.
    if (import.meta.env.DEV) Object.assign(window, { game });
  })
  .catch((e: Error) => {
    document.body.textContent = `Spillet kunne ikke starte: ${e.message}`;
  });
