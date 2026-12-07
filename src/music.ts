import { settings } from "./settings";

// Background music while you play. The file is public/audio/lokal/musikk.mp3, which git ignores: music we may
// not share stays on your own computer. Without the file the game is silent, nothing else changes.

export class Music {
  private audio: HTMLAudioElement;
  private missing = false;
  private muted = false;
  private wanted = false;

  constructor(base: string) {
    this.audio = new Audio(`${base}audio/lokal/musikk.mp3`);
    this.audio.loop = true;
    this.audio.volume = 0.35;
    this.audio.preload = "auto";
    this.audio.addEventListener("error", () => (this.missing = true));
  }

  /** Call every frame: true while the music should play (in the street, the cellar, a prank). */
  want(on: boolean): void {
    this.audio.volume = 0.35 * settings.music;
    if (on === this.wanted) return;
    this.wanted = on;
    this.apply();
  }

  /** M turns it off and on. */
  toggle(): void {
    this.muted = !this.muted;
    this.apply();
  }

  private apply(): void {
    if (this.missing) return;
    if (this.wanted && !this.muted) this.audio.play().catch(() => {}); // blocked until the first key press: fine
    else this.audio.pause();
  }
}
