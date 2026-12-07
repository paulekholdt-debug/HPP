// The player's settings: how loud the music, the sound effects and the voices are. Kept in the browser, apart from
// the saved game, so a new game keeps them.

const KEY = "pakten-innstillinger";

export interface Settings {
  /** 0 to 1. */
  music: number;
  sfx: number;
  voice: number;
}

export const settings: Settings = { music: 0.8, sfx: 1, voice: 1 };

export function loadSettings(): void {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    for (const k of ["music", "sfx", "voice"] as const) {
      const v = o[k];
      if (typeof v === "number" && v >= 0 && v <= 1) settings[k] = v;
    }
  } catch { /* none or broken: the defaults */ }
}

export function saveSettings(): void {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* blocked: they last until the page closes */ }
}
