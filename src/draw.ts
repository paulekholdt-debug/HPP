// Drawing helpers: tiles from the atlas, people, small pixel icons, text boxes.
import { ATLAS_COLS, BARS, BUS_STOP, POOL_FLOOR, SLIDE, SWING, BOARD, CHALK, DESK, GYM_FLOOR, LOCKER, WALL_BARS, FENCE_C, FENCE_H, FENCE_V, MATTRESS, PC, PHONE, WALL, readWall, type WallPart, type WallStyle } from "./map";

export const TILE = 16;

let atlas: HTMLImageElement;

export function loadAtlas(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { atlas = img; resolve(); };
    img.onerror = () => reject(new Error(`Fant ikke ${src}`));
    img.src = src;
  });
}

export function drawTile(g: CanvasRenderingContext2D, id: number, x: number, y: number, size: number): void {
  if (id >= 0) {
    const sx = (id % ATLAS_COLS) * TILE, sy = Math.floor(id / ATLAS_COLS) * TILE;
    g.drawImage(atlas, sx, sy, TILE, TILE, x, y, size, size);
    return;
  }
  const p = size / TILE; // one atlas pixel
  const wall = readWall(id);
  if (wall) { drawWall(g, wall.style, wall.part, x, y, p); return; }
  if (id === FENCE_H || id === FENCE_V || id === FENCE_C) { drawFence(g, id, x, y, p); return; }
  if (id === WALL) {
    g.fillStyle = "#2a2433"; g.fillRect(x, y, size, size);
    g.fillStyle = "#352d40"; g.fillRect(x, y + size - 3 * p, size, 3 * p);
  } else if (id === MATTRESS) {
    g.fillStyle = "#a8a29e"; g.fillRect(x, y + 2 * p, size, 12 * p);
    g.fillStyle = "#e7e5e4"; g.fillRect(x, y + 2 * p, 4 * p, 12 * p);
  } else if (id === PHONE) {
    g.fillStyle = "#57534e"; g.fillRect(x + p, y + 6 * p, 14 * p, 10 * p);
    g.fillStyle = "#dc2626"; g.fillRect(x + 3 * p, y + 2 * p, 10 * p, 6 * p);
    g.fillStyle = "#991b1b"; g.fillRect(x + 4 * p, y + 1 * p, 8 * p, 2 * p);
  } else if (id === PC) {
    g.fillStyle = "#78350f"; g.fillRect(x, y + 9 * p, size, 5 * p);
    g.fillStyle = "#451a03"; g.fillRect(x + p, y + 14 * p, 2 * p, 2 * p); g.fillRect(x + 13 * p, y + 14 * p, 2 * p, 2 * p);
    g.fillStyle = "#d6d3d1"; g.fillRect(x + 3 * p, y, 10 * p, 8 * p); g.fillRect(x + 7 * p, y + 8 * p, 2 * p, p);
    g.fillStyle = "#b91c1c"; g.fillRect(x + 4 * p, y + p, 8 * p, 6 * p);
    g.fillStyle = "#fde68a"; g.fillRect(x + 5 * p, y + 2 * p, 3 * p, p);
    g.fillStyle = "#e7e5e4"; g.fillRect(x + 4 * p, y + 10 * p, 8 * p, 2 * p);
  } else if (id === LOCKER) {
    const r = (cx: number, cy: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x + cx * p, y + cy * p, w * p, h * p); };
    r(0, 0, 16, 16, "#1e3a8a"); r(1, 1, 6, 14, "#3b82f6"); r(9, 1, 6, 14, "#3b82f6");
    r(2, 3, 4, 1, "#1e3a8a"); r(2, 5, 4, 1, "#1e3a8a"); r(10, 3, 4, 1, "#1e3a8a"); r(10, 5, 4, 1, "#1e3a8a");
    r(5, 9, 1, 2, "#e5e7eb"); r(13, 9, 1, 2, "#e5e7eb");
  } else if (id === DESK) {
    g.fillStyle = "#b45309"; g.fillRect(x + p, y + 3 * p, 14 * p, 8 * p);
    g.fillStyle = "#d97706"; g.fillRect(x + p, y + 3 * p, 14 * p, 2 * p);
    g.fillStyle = "#78350f"; g.fillRect(x + 2 * p, y + 11 * p, 2 * p, 4 * p); g.fillRect(x + 12 * p, y + 11 * p, 2 * p, 4 * p);
    g.fillStyle = "#f9fafb"; g.fillRect(x + 4 * p, y + 6 * p, 4 * p, 3 * p);
  } else if (id === BOARD) {
    g.fillStyle = "#2a2433"; g.fillRect(x, y, size, size);
    g.fillStyle = "#a16207"; g.fillRect(x, y + 2 * p, size, 11 * p);
    g.fillStyle = "#14532d"; g.fillRect(x, y + 3 * p, size, 9 * p);
    g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(x + 3 * p, y + 5 * p, 6 * p, p); g.fillRect(x + 5 * p, y + 8 * p, 8 * p, p);
  } else if (id === GYM_FLOOR) {
    g.fillStyle = "#d9a066"; g.fillRect(x, y, size, size);
    g.fillStyle = "#c48a50"; for (let k = 0; k < 16; k += 4) g.fillRect(x, y + k * p, size, p / 2 + 0.5);
  } else if (id === WALL_BARS) {
    g.fillStyle = "#2a2433"; g.fillRect(x, y, size, size);
    g.fillStyle = "#a16207"; g.fillRect(x + 2 * p, y, 2 * p, size); g.fillRect(x + 12 * p, y, 2 * p, size);
    g.fillStyle = "#d97706"; for (let k = 1; k < 16; k += 3) g.fillRect(x + 2 * p, y + k * p, 12 * p, p);
  } else if (id === BARS) {
    g.fillStyle = "rgba(0,0,0,.25)"; for (let k = 1; k < 16; k += 4) g.fillRect(x + (k + 2) * p, y + p, p, size - p);
    g.fillStyle = "#374151"; g.fillRect(x, y + p, size, 2 * p); g.fillRect(x, y + 12 * p, size, 2 * p);
    g.fillStyle = "#4b5563"; for (let k = 1; k < 16; k += 4) g.fillRect(x + k * p, y, 2 * p, size);
    g.fillStyle = "#9ca3af"; for (let k = 1; k < 16; k += 4) g.fillRect(x + k * p, y, p / 2 + 0.5, size);
  } else if (id === BUS_STOP) {
    g.fillStyle = "#6b7280"; g.fillRect(x + 7 * p, y + 4 * p, 2 * p, 12 * p);
    g.fillStyle = "#facc15"; g.fillRect(x + 3 * p, y, 10 * p, 6 * p);
    g.fillStyle = "#1f2937"; g.fillRect(x + 4 * p, y + p, 8 * p, 4 * p);
    g.fillStyle = "#facc15"; g.fillRect(x + 5 * p, y + 2 * p, 2 * p, 2 * p); g.fillRect(x + 9 * p, y + 2 * p, 2 * p, 2 * p);
  } else if (id === SLIDE) {
    g.fillStyle = "#6b7280"; g.fillRect(x + 2 * p, y + 2 * p, p, 14 * p); g.fillRect(x + 13 * p, y + 2 * p, p, 14 * p);
    g.fillStyle = "#ef4444"; g.fillRect(x + 4 * p, y, 8 * p, 16 * p);
    g.fillStyle = "#fca5a5"; g.fillRect(x + 5 * p, y, 2 * p, 16 * p);
  } else if (id === SWING) {
    g.fillStyle = "#4b5563"; g.fillRect(x, y + p, size, 2 * p);
    g.fillStyle = "#9ca3af"; g.fillRect(x + 4 * p, y + 3 * p, p / 2 + 0.5, 9 * p); g.fillRect(x + 11 * p, y + 3 * p, p / 2 + 0.5, 9 * p);
    g.fillStyle = "#b45309"; g.fillRect(x + 3 * p, y + 12 * p, 10 * p, 2 * p);
  } else if (id === POOL_FLOOR) {
    g.fillStyle = "#e0f2fe"; g.fillRect(x, y, size, size);
    g.fillStyle = "#bae6fd"; g.fillRect(x, y, size, p / 2 + 0.5); g.fillRect(x, y + 8 * p, size, p / 2 + 0.5);
    g.fillRect(x, y, p / 2 + 0.5, size); g.fillRect(x + 8 * p, y, p / 2 + 0.5, size);
  } else if (id === CHALK) {
    ["#f87171", "#fbbf24", "#4ade80", "#60a5fa"].forEach((c, i) => {
      g.fillStyle = c; g.fillRect(x - 4 * p, y + (5 + i * 2) * p, 24 * p, 2 * p);
    });
  }
}

/** A low iron fence, dark green, round the park. */
function drawFence(g: CanvasRenderingContext2D, id: number, x: number, y: number, p: number): void {
  const r = (cx: number, cy: number, w: number, h: number, col: string) => {
    g.fillStyle = col; g.fillRect(Math.round(x + cx * p), Math.round(y + cy * p), Math.ceil(w * p), Math.ceil(h * p));
  };
  const dark = "#1f3a2c", light = "#3f6b52";
  if (id === FENCE_H || id === FENCE_C) {
    r(0, 9, 16, 1, "rgba(0,0,0,.25)");
    r(0, 3, 16, 1, light); r(0, 7, 16, 1, dark);
    for (let k = 0; k < 16; k += 4) { r(k + 1, 2, 1, 7, dark); r(k + 1, 1, 1, 1, light); }
  }
  if (id === FENCE_V || id === FENCE_C) {
    r(5, 0, 1, 16, "rgba(0,0,0,.25)");
    r(2, 0, 1, 16, light); r(4, 0, 1, 16, dark);
    for (let k = 0; k < 16; k += 4) r(1, k + 1, 4, 1, dark);
  }
}

const WALL_COLOURS: Record<WallStyle, { base: string; line: string; kind: "panel" | "brick" | "slab" }> = {
  hvit: { base: "#ece6d8", line: "#cfc6b2", kind: "panel" },
  gul: { base: "#e9c46a", line: "#c9a24a", kind: "panel" },
  rod: { base: "#b5523b", line: "#8f3d2b", kind: "panel" },
  mur: { base: "#a9503c", line: "#7f3a2b", kind: "brick" },
  betong: { base: "#b8b8b0", line: "#9a9a92", kind: "slab" },
};

/** One tile of a house front: wood panels, bricks or concrete, with a window or a door. */
function drawWall(g: CanvasRenderingContext2D, style: WallStyle, part: WallPart, x: number, y: number, p: number): void {
  const c = WALL_COLOURS[style];
  const r = (cx: number, cy: number, w: number, h: number, col: string) => {
    g.fillStyle = col; g.fillRect(Math.round(x + cx * p), Math.round(y + cy * p), Math.ceil(w * p), Math.ceil(h * p));
  };
  r(0, 0, 16, 16, c.base);
  if (c.kind === "panel") for (let k = 1; k < 16; k += 4) r(k, 0, 1, 16, c.line);
  if (c.kind === "brick") for (let row = 0; row < 4; row++) {
    r(0, row * 4 + 3, 16, 1, c.line);
    for (let k = row % 2 ? 2 : 6; k < 16; k += 8) r(k, row * 4, 1, 3, c.line);
  }
  if (c.kind === "slab") { r(0, 7, 16, 1, c.line); r(7, 0, 1, 16, c.line); }
  r(0, 0, 16, 2, "rgba(0,0,0,.28)"); // the shadow under the eaves
  r(0, 14, 16, 2, "#6b6458"); // the base
  if (part === "vindu") {
    r(3, 3, 10, 9, "#f8fafc");
    r(4, 4, 8, 7, "#7fb3d5");
    r(5, 5, 2, 2, "#c7e3f4");
    r(7.5, 4, 1, 7, "#f8fafc");
    r(4, 7, 8, 1, "#f8fafc");
    r(2, 12, 12, 1, "#e5e7eb");
  } else if (part === "dor") {
    r(3, 2, 10, 12, "#f8fafc");
    r(4, 3, 8, 11, style === "betong" ? "#475569" : "#7c4a21");
    r(5, 4, 6, 3, style === "betong" ? "#64748b" : "#a16207");
    r(10, 9, 1, 1, "#facc15");
    r(3, 14, 10, 2, "#9ca3af"); // the step
  }
}

export type Dir = "down" | "up" | "left" | "right";
const DIR_COL: Record<Dir, number> = { left: 0, down: 1, up: 2, right: 3 };

/** The walk cycle: step, stand, other step, stand (the sheet has a standing frame and two steps). */
const WALK = [1, 0, 2, 0];
export function walkFrame(moving: boolean, anim: number): number {
  return moving ? WALK[Math.floor(anim * 10) % WALK.length] : 0;
}

/** Draw a person from the character sheet. (x, y) = the feet, in screen pixels. */
export function drawPerson(g: CanvasRenderingContext2D, base: number, dir: Dir, frame: number, x: number, y: number, size: number): void {
  const id = base + frame * ATLAS_COLS + DIR_COL[dir];
  drawTile(g, id, Math.round(x - size / 2), Math.round(y - size), size);
}

/** A tiny face in a bubble: 4 glad, 0 crying. */
export function drawMood(g: CanvasRenderingContext2D, mood: number, x: number, y: number, p: number): void {
  const w = 11 * p, h = 10 * p;
  const left = Math.round(x - w / 2), top = Math.round(y - h);
  g.fillStyle = "#111"; g.fillRect(left - p, top - p, w + 2 * p, h + 2 * p);
  g.fillStyle = "#fff"; g.fillRect(left, top, w, h);
  g.fillStyle = "#111";
  const px = (cx: number, cy: number, cw = 1, ch = 1) => g.fillRect(left + cx * p, top + cy * p, cw * p, ch * p);
  px(3, 3); px(7, 3);
  if (mood >= 4) { px(3, 6); px(7, 6); px(4, 7, 3); }
  else if (mood === 3) { px(4, 7, 3); }
  else if (mood === 2) { px(3, 7, 5); px(2, 2, 2); px(7, 2, 2); }
  else if (mood === 1) { px(4, 6, 3); px(3, 7); px(7, 7); }
  else { px(4, 6, 3); px(3, 7); px(7, 7); g.fillStyle = "#3b82f6"; px(2, 4, 1, 3); px(8, 4, 1, 3); }
}

export const MOOD_COLORS = ["#3b82f6", "#f97316", "#facc15", "#a3e635", "#22c55e"];

export function coin(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.fillStyle = "#b45309"; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#facc15"; g.beginPath(); g.arc(x, y, r * 0.75, 0, Math.PI * 2); g.fill();
}

export function ghost(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.fillStyle = "#e5e7eb";
  g.beginPath(); g.arc(x, y - r * 0.2, r * 0.8, Math.PI, 0); g.lineTo(x + r * 0.8, y + r * 0.8);
  for (let i = 0; i < 3; i++) g.lineTo(x + r * 0.8 - (i + 0.5) * (r * 1.6 / 3), y + r * (i % 2 ? 0.8 : 0.4));
  g.lineTo(x - r * 0.8, y + r * 0.8); g.closePath(); g.fill();
  g.fillStyle = "#111"; g.fillRect(x - r * 0.4, y - r * 0.3, r * 0.2, r * 0.3); g.fillRect(x + r * 0.2, y - r * 0.3, r * 0.2, r * 0.3);
}

export function hourglass(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.fillStyle = "#d6d3d1";
  g.fillRect(x - r * 0.7, y - r, r * 1.4, r * 0.2); g.fillRect(x - r * 0.7, y + r * 0.8, r * 1.4, r * 0.2);
  g.fillStyle = "#fde68a";
  g.beginPath(); g.moveTo(x - r * 0.5, y - r * 0.8); g.lineTo(x + r * 0.5, y - r * 0.8); g.lineTo(x, y); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * 0.5, y + r * 0.8); g.lineTo(x - r * 0.5, y + r * 0.8); g.closePath(); g.fill();
}

export function eye(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.fillStyle = "#f9fafb"; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#111"; g.beginPath(); g.arc(x, y, r * 0.35, 0, Math.PI * 2); g.fill();
}

/** The game's colours: dark ink panels with a gold edge, parchment for cards. */
export const UI = {
  ink: "rgba(29,21,32,.96)",
  ink2: "#2b2030",
  gold: "#d4a63a",
  parchment: "#f3e9d2",
  blood: "#b91c1c",
  text: "#f3e9d2",
  muted: "#a8a29e",
};
export const FONT = '"Pixelify Sans", system-ui, sans-serif';

/** A panel: square-ish corners, a gold edge and a thin inner line, like an old game. */
export function box(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, border = UI.gold, fill = UI.ink): void {
  g.fillStyle = fill;
  g.beginPath(); g.roundRect(x, y, w, h, 3); g.fill();
  g.strokeStyle = border; g.lineWidth = 2; g.stroke();
  g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 1;
  g.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
}

export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size = 16, color = "#f9fafb", align: CanvasTextAlign = "left", bold = false): void {
  g.font = `${bold ? "700 " : ""}${size}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillText(s, x, y);
}

/** Break a text into lines that fit a width. */
export function wrap(g: CanvasRenderingContext2D, s: string, width: number, size = 16): string[] {
  g.font = `${size}px ${FONT}`;
  const out: string[] = [];
  for (const para of s.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width > width && line) { out.push(line); line = word; }
      else line = next;
    }
    out.push(line);
  }
  return out;
}
