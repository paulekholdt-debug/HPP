// Saving the game in the browser (localStorage), so you can go on next time. One save; a new game or the end wipes it.
// What is read back is checked: a broken or old save is thrown away, never half used.
import type { Stats } from "./state";

const KEY = "pakten-lagring-1";

export type Where = "street" | "office" | "school" | "police";

export interface SaveData {
  stats: Stats;
  items: string[];
  /** Used-up wares in stock, by name. */
  stock: Record<string, number>;
  missionIdx: number;
  missionActive: boolean;
  missionCount: number;
  kevin: { hired: boolean; morale: number };
  lastStage: number;
  where: Where;
  x: number;
  y: number;
  bank: number;
  /** Mails that have arrived, and those read. */
  mails: string[];
  read: string[];
  bonusDone: string[];
  campaigns: string[];
  timesCaught: number;
  bought: number;
  /** Took the devil's job: the game goes on without an end. */
  hired: boolean;
}

export function save(d: SaveData): void {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* full or blocked: the game goes on unsaved */ }
}

export function wipe(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to do */ }
}

export function load(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return check(JSON.parse(raw));
  } catch {
    return null;
  }
}

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === "string");

/** The save if every field is there and of the right kind, else null. */
export function check(o: unknown): SaveData | null {
  if (!o || typeof o !== "object") return null;
  const d = o as Record<string, unknown>;
  const s = d.stats as Record<string, unknown> | undefined;
  const k = d.kevin as Record<string, unknown> | undefined;
  const stock = d.stock as Record<string, unknown> | undefined;
  const ok =
    !!s && ["kroner", "sjeler", "dager", "mistanke", "grat"].every((f) => num(s[f])) &&
    strings(d.items) && strings(d.mails) && strings(d.read) && strings(d.bonusDone) && strings(d.campaigns) &&
    !!stock && typeof stock === "object" && Object.values(stock).every(num) &&
    ["missionIdx", "missionCount", "lastStage", "x", "y", "bank", "timesCaught", "bought"].every((f) => num(d[f])) &&
    typeof d.missionActive === "boolean" && typeof d.hired === "boolean" &&
    !!k && typeof k.hired === "boolean" && num(k.morale) &&
    (d.where === "street" || d.where === "office" || d.where === "school" || d.where === "police");
  return ok ? (d as unknown as SaveData) : null;
}
