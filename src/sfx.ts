// Sound effects and the music of the opening animation: public/audio/sfx/ and public/audio/musikk/
// (made with ElevenLabs, see README.md). A sound that will not play is skipped: the game never waits for one.

import { settings } from "./settings";

export const SFX = [
  "splash", "pop", "gulls", "cry", "coin", "soul", "phone", "blip", "caught", "summon", "vanish", "scribble", "hiss",
] as const;
export type SfxName = (typeof SFX)[number];

const base = import.meta.env.BASE_URL;
const cache = new Map<SfxName, HTMLAudioElement>();
let muted = false;


export function setSfxMuted(on: boolean): void {
  muted = on;
}

/** Play a sound once. Several at once are fine: each play is its own copy. */
export function sfx(name: SfxName, volume = 0.7): void {
  if (muted) return;
  let a = cache.get(name);
  if (!a) {
    a = new Audio(`${base}audio/sfx/${name}.mp3`);
    a.preload = "auto";
    cache.set(name, a);
  }
  const copy = a.cloneNode() as HTMLAudioElement;
  copy.volume = Math.min(1, volume * settings.sfx);
  copy.play().catch(() => {});
}

/** A looping music track that fades in and out. */
export class Track {
  private a: HTMLAudioElement;
  private target = 0;

  constructor(file: string, private loud = 0.35) {
    this.a = new Audio(`${base}audio/musikk/${file}.mp3`);
    this.a.loop = true;
    this.a.volume = 0;
    this.a.preload = "auto";
  }

  /** Fade towards playing (true) or silence (false). */
  fade(on: boolean): void {
    this.target = on ? this.loud : 0;
    if (on && this.a.paused) this.a.play().catch(() => {});
  }

  /** Call every frame. */
  update(dt: number, muted: boolean): void {
    const goal = muted ? 0 : this.target * settings.music;
    const v = this.a.volume;
    const next = goal > v ? Math.min(goal, v + dt * 0.5) : Math.max(goal, v - dt * 0.8);
    this.a.volume = Math.max(0, Math.min(1, next));
    if (this.target === 0 && next === 0 && !this.a.paused) this.a.pause();
  }

  stop(): void {
    this.target = 0;
    this.a.pause();
  }
}
