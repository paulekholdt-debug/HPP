// The PC in the office: a desktop with programs. The first one is Rema 666, the shop (wares in content.ts: WARES).
// More programs go in APPS; one that is not ready yet shows as "kommer snart".
import { type Item, type Ware, WARES } from "./content";
import { FONT, UI, text, wrap } from "./draw";
import { drawIcon } from "./icons";

export interface PcHost {
  kroner(): number;
  mistanke(): number;
  has(item: Item): boolean;
  /** Pay for a ware and deliver it. */
  buy(w: Ware): void;
  hit(...keys: string[]): boolean;
  confirm(): boolean;
  addHit(x: number, y: number, w: number, h: number, fn: () => void): void;
  blip(): void;
}

type App = "desktop" | "rema";

const APPS: { name: string; app?: App }[] = [
  { name: "Rema 666", app: "rema" },
  { name: "E-post" },
  { name: "Nettbank" },
];

export class Pc {
  open = true;
  private app: App = "desktop";
  private sel = 0;
  private msg = "";

  constructor(private host: PcHost) {}

  update(): void {
    const h = this.host;
    const n = this.app === "desktop" ? APPS.length : WARES.length;
    if (h.hit("arrowright", "d", "arrowdown", "s")) { this.sel = (this.sel + 1) % n; h.blip(); }
    if (h.hit("arrowleft", "a", "arrowup", "w")) { this.sel = (this.sel + n - 1) % n; h.blip(); }
    if (h.hit("escape")) { this.back(); return; }
    if (h.confirm()) this.pick(this.sel);
  }

  private back(): void {
    if (this.app === "desktop") { this.open = false; return; }
    this.app = "desktop";
    this.sel = 0;
    this.msg = "";
  }

  private pick(i: number): void {
    this.sel = i;
    if (this.app === "desktop") {
      const a = APPS[i];
      if (!a.app) { this.msg = `${a.name} kommer snart.`; return; }
      this.app = a.app;
      this.sel = 0;
      this.msg = "";
      return;
    }
    const w = WARES[i];
    const why = this.cannot(w);
    if (why) { this.msg = why; return; }
    this.host.buy(w);
    this.msg = `${w.name} er levert. En flaggermus slapp pakken ned pipa.`;
  }

  /** Why a ware cannot be bought now, or null. */
  private cannot(w: Ware): string | null {
    if (w.soon) return `${w.name} kommer snart.`;
    if (w.item && this.host.has(w.item)) return `Du har allerede ${w.name.toLowerCase()}.`;
    if (w.calm && this.host.mistanke() === 0) return "Ingen mistenker deg nå. Spar pengene.";
    if (this.host.kroner() < w.price) return `Du har ikke råd. Du har ${this.host.kroner()} kr.`;
    return null;
  }

  render(g: CanvasRenderingContext2D, W: number, H: number): void {
    g.fillStyle = "rgba(0,0,0,.6)";
    g.fillRect(0, 0, W, H);
    // the monitor
    const mw = Math.min(W - 40, 960), mh = Math.min(H - 70, 600);
    const mx = (W - mw) / 2, my = Math.max(52, (H - mh) / 2);
    g.fillStyle = "#d6d3d1"; g.beginPath(); g.roundRect(mx, my, mw, mh, 10); g.fill();
    g.fillStyle = "#a8a29e"; g.fillRect(mx + mw / 2 - 40, my + mh, 80, 10);
    const sx = mx + 16, sy = my + 16, sw = mw - 32, sh = mh - 32;
    if (this.app === "desktop") this.renderDesktop(g, sx, sy, sw, sh);
    else this.renderRema(g, sx, sy, sw, sh);
    // close button
    const bx = mx + mw - 30, by = my + 2;
    text(g, "x", bx + 9, by + 13, 16, "#57534e", "center", true);
    this.host.addHit(bx, by, 22, 16, () => { this.open = false; });
  }

  private renderDesktop(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    const grad = g.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, "#3b0a0a"); grad.addColorStop(1, "#120406");
    g.fillStyle = grad; g.fillRect(x, y, w, h);
    text(g, "Erlings PC", x + w / 2, y + h / 2 + 20, 40, "rgba(255,255,255,.06)", "center", true);
    APPS.forEach((a, i) => {
      const ix = x + 30 + i * 120, iy = y + 30;
      const sel = i === this.sel;
      if (sel) { g.fillStyle = "rgba(250,204,21,.18)"; g.fillRect(ix - 10, iy - 8, 100, 112); }
      this.appIcon(g, a.name, ix + 10, iy, 60, !a.app);
      text(g, a.name, ix + 40, iy + 82, 13, a.app ? "#f9fafb" : "#9ca3af", "center", sel);
      if (!a.app) text(g, "kommer snart", ix + 40, iy + 98, 11, "#9ca3af", "center");
      this.host.addHit(ix - 10, iy - 8, 100, 112, () => this.pick(i));
    });
    // the taskbar
    g.fillStyle = "#1c1917"; g.fillRect(x, y + h - 30, w, 30);
    text(g, this.msg || "Piltaster: velg   Enter: åpne   Esc: slå av", x + 12, y + h - 10, 13, this.msg ? "#fde68a" : "#a8a29e");
    text(g, "06:66", x + w - 12, y + h - 10, 13, "#f9fafb", "right", true);
  }

  private appIcon(g: CanvasRenderingContext2D, name: string, x: number, y: number, s: number, grey: boolean): void {
    g.globalAlpha = grey ? 0.45 : 1;
    if (name === "Rema 666") {
      g.fillStyle = UI.blood; g.fillRect(x, y, s, s);
      text(g, "REMA", x + s / 2, y + s * 0.42, s * 0.24, "#fff", "center", true);
      text(g, "666", x + s / 2, y + s * 0.82, s * 0.34, "#facc15", "center", true);
    } else if (name === "E-post") {
      g.fillStyle = "#e7e5e4"; g.fillRect(x, y + s * 0.2, s, s * 0.6);
      g.strokeStyle = "#57534e"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y + s * 0.2); g.lineTo(x + s / 2, y + s * 0.55); g.lineTo(x + s, y + s * 0.2); g.stroke();
    } else {
      g.fillStyle = "#a16207"; g.fillRect(x, y + s * 0.15, s, s * 0.7);
      text(g, "kr", x + s / 2, y + s * 0.65, s * 0.4, "#fef3c7", "center", true);
    }
    g.globalAlpha = 1;
  }

  private renderRema(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    g.fillStyle = "#f5f5f4"; g.fillRect(x, y, w, h);
    // the top bar
    g.fillStyle = UI.blood; g.fillRect(x, y, w, 64);
    text(g, "REMA", x + 20, y + 44, 30, "#fff", "left", true);
    g.font = `700 30px ${FONT}`;
    text(g, "666", x + 28 + g.measureText("REMA").width, y + 44, 30, "#facc15", "left", true);
    text(g, "Lave priser. Evig pris.", x + w - 20, y + 40, 16, "#fee2e2", "right");
    text(g, `Du har ${this.host.kroner()} kr`, x + 20, y + 92, 16, "#1c1917", "left", true);
    text(g, "Levering på døra innen ett sekund", x + w - 20, y + 92, 13, "#78716c", "right");
    // the wares
    const gap = 16, n = WARES.length;
    const cw = Math.min(190, (w - 40 - gap * (n - 1)) / n), ch = Math.min(h - 170, cw * 1.45);
    const left = x + (w - (cw * n + gap * (n - 1))) / 2, top = y + 112;
    WARES.forEach((ware, i) => {
      const cx = left + i * (cw + gap);
      this.wareCard(g, ware, cx, top, cw, ch, i === this.sel);
      this.host.addHit(cx, top, cw, ch, () => this.pick(i));
    });
    // the line at the bottom
    g.fillStyle = "#e7e5e4"; g.fillRect(x, y + h - 30, w, 30);
    text(g, this.msg || "Piltaster: velg   Enter: kjøp   Esc: tilbake", x + 12, y + h - 10, 13, this.msg ? UI.blood : "#57534e", "left", !!this.msg);
  }

  private wareCard(g: CanvasRenderingContext2D, w: Ware, x: number, y: number, cw: number, ch: number, sel: boolean): void {
    const why = this.cannot(w);
    const owned = !!w.item && this.host.has(w.item);
    g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x, y, cw, ch, 6); g.fill();
    g.strokeStyle = sel ? "#facc15" : "#d6d3d1"; g.lineWidth = sel ? 4 : 2; g.stroke();
    const p = Math.floor((cw * 0.42) / 12);
    g.globalAlpha = w.soon ? 0.4 : 1;
    drawIcon(g, w.icon, x + (cw - 12 * p) / 2, y + 16, p);
    g.globalAlpha = 1;
    let ty = y + 16 + 12 * p + 24;
    for (const l of wrap(g, w.name, cw - 16, 15).slice(0, 2)) { text(g, l, x + cw / 2, ty, 15, "#1c1917", "center", true); ty += 18; }
    ty += 2;
    for (const l of wrap(g, w.text, cw - 20, 12).slice(0, 3)) { text(g, l, x + cw / 2, ty, 12, "#57534e", "center"); ty += 15; }
    // price tag and button
    const label = w.soon ? "Kommer snart" : owned ? "Har den" : `${w.price} kr`;
    const bh = 30, by = y + ch - bh - 10;
    g.fillStyle = w.soon || owned ? "#d6d3d1" : why ? "#fca5a5" : UI.blood;
    g.beginPath(); g.roundRect(x + 10, by, cw - 20, bh, 4); g.fill();
    text(g, label, x + cw / 2, by + 21, 15, w.soon || owned ? "#57534e" : "#fff", "center", true);
  }
}

