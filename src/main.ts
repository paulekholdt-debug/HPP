import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/700.css";
import { loadAtlas } from "./draw";
import { Game } from "./game";

const canvas = document.querySelector<HTMLCanvasElement>("#game")!;

// The canvas draws text with the pixel font only once it is loaded: wait for it (a few ms), then start.
Promise.all([
  loadAtlas(`${import.meta.env.BASE_URL}assets/urban.png`),
  document.fonts.load('16px "Pixelify Sans"'),
  document.fonts.load('700 16px "Pixelify Sans"'),
])
  .then(() => {
    const game = new Game(canvas);
    game.start();
    // In development, `game` in the browser console lets you step the game by hand.
    if (import.meta.env.DEV) Object.assign(window, { game });
  })
  .catch((e: Error) => {
    document.body.textContent = `Spillet kunne ikke starte: ${e.message}`;
  });
