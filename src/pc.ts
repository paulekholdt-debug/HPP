// The PC in the office: a desktop with programs. Rema 666 is the shop (wares in content.ts: WARES), E-post holds the
// devil's mails (MAILS), Nettbank keeps money safe from the police and gives interest.
// More programs go in APPS; one without an `app` shows as "kommer snart".
import { type Item, type Mail, type Ware, WARES } from "./content";
import { FONT, UI, text, wrap } from "./draw";
import { drawIcon } from "./icons";

export interface PcHost {
  kroner(): number;
  mistanke(): number;
  /** The stage you are on (wares open by stage). */
  stage(): number;
  has(item: Item): boolean;
  /** Pay for a ware and deliver it. */
  buy(w: Ware): void;
  /** How many of a used-up ware you have. */
  stock(w: Ware): number;
  /** The mails that have arrived, newest first. */
  mails(): Mail[];
  isRead(id: string): boolean;
  markRead(id: string): void;
  bonusDone(kid: string): boolean;
  bank(): number;
  /** Share a minute. */
  bankRate: number;
  /** kr > 0: cash into the bank; kr < 0: out of it. */
  move(kr: number): void;
  hit(...keys: string[]): boolean;
  confirm(): boolean;
  addHit(x: number, y: number, w: number, h: number, fn: () => void): void;
  blip(): void;
}

type App = "desktop" | "rema" | "mail" | "bank";

const APPS: { name: string; app?: App }[] = [
  { name: "Rema 666", app: "rema" },
  { name: "E-post", app: "mail" },
  { name: "Nettbank", app: "bank" },
];

/** The Nettbank's buttons: kroner moved (Infinity = all). */
const BANK_BUTTONS: { label: string; kr: number }[] = [
  { label: "Sett inn 10 kr", kr: 10 },
  { label: "Sett inn alt", kr: Infinity },
  { label: "Ta ut 10 kr", kr: -10 },
  { label: "Ta ut alt", kr: -Infinity },
];

export class Pc {
  open = true;
  private app: App = "desktop";
  private sel = 0;
  private msg = "";

  constructor(private host: PcHost) {}

  update(): void {
    const h = this.host;
    const n = this.app === "desktop" ? APPS.length : this.app === "rema" ? WARES.length
      : this.app === "mail" ? Math.max(1, h.mails().length) : BANK_BUTTONS.length;
    if (h.hit("arrowright", "d", "arrowdown", "s")) { this.sel = (this.sel + 1) % n; h.blip(); }
    if (h.hit("arrowleft", "a", "arrowup", "w")) { this.sel = (this.sel + n - 1) % n; h.blip(); }
    if (h.hit("escape")) { this.back(); return; }
    if (h.confirm()) this.pick(this.sel);
    if (this.app === "mail") { const m = h.mails()[this.sel]; if (m) h.markRead(m.id); }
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
    if (this.app === "mail") return;
    if (this.app === "bank") {
      const b = BANK_BUTTONS[i];
      const before = this.host.kroner();
      this.host.move(b.kr === Infinity ? before : b.kr === -Infinity ? -Math.floor(this.host.bank()) : b.kr);
      const moved = Math.abs(this.host.kroner() - before);
      this.msg = moved === 0 ? (b.kr > 0 ? "Du har ingen kontanter." : "Kontoen er tom.") : b.kr > 0 ? `${moved} kr satt inn.` : `${moved} kr tatt ut.`;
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
    if (w.stage && this.host.stage() < w.stage) return `${w.name} kan bestilles fra trinn ${w.stage}.`;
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
    else if (this.app === "rema") this.renderRema(g, sx, sy, sw, sh);
    else if (this.app === "mail") this.renderMail(g, sx, sy, sw, sh);
    else this.renderBank(g, sx, sy, sw, sh);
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
      const unread = a.app === "mail" ? this.host.mails().filter((m) => !this.host.isRead(m.id)).length : 0;
      if (unread > 0) {
        g.fillStyle = UI.blood; g.beginPath(); g.arc(ix + 70, iy + 2, 11, 0, Math.PI * 2); g.fill();
        text(g, String(unread), ix + 70, iy + 7, 13, "#fff", "center", true);
      }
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
    // the wares, in rows of up to five
    const gap = 12, n = WARES.length, cols = Math.min(5, n), rows = Math.ceil(n / cols);
    const cw = Math.min(170, (w - 40 - gap * (cols - 1)) / cols), ch = Math.min((h - 150 - gap * (rows - 1)) / rows, cw * 1.9);
    const left = x + (w - (cw * cols + gap * (cols - 1))) / 2, top = y + 106;
    WARES.forEach((ware, i) => {
      const cx = left + (i % cols) * (cw + gap), cy = top + Math.floor(i / cols) * (ch + gap);
      this.wareCard(g, ware, cx, cy, cw, ch, i === this.sel);
      this.host.addHit(cx, cy, cw, ch, () => this.pick(i));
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
    const locked = !!w.soon || (!!w.stage && this.host.stage() < w.stage);
    const p = Math.max(2, Math.floor(Math.min(cw * 0.3, ch * 0.22) / 12));
    g.globalAlpha = locked ? 0.4 : 1;
    drawIcon(g, w.icon, x + (cw - 12 * p) / 2, y + 10, p);
    g.globalAlpha = 1;
    let ty = y + 10 + 12 * p + 18;
    for (const l of wrap(g, w.name, cw - 16, 14).slice(0, 2)) { text(g, l, x + cw / 2, ty, 14, "#1c1917", "center", true); ty += 16; }
    const room = Math.max(0, Math.floor((y + ch - 66 - ty) / 14) + 1);
    for (const l of wrap(g, w.text, cw - 18, 11).slice(0, Math.min(3, room))) { text(g, l, x + cw / 2, ty, 11, "#57534e", "center"); ty += 14; }
    const have = w.card ? this.host.stock(w) : 0;
    if (have > 0) text(g, `Du har ${have}`, x + cw / 2, y + ch - 44, 12, UI.blood, "center", true);
    // price tag and button
    const label = w.soon ? "Kommer snart" : owned ? "Har den" : locked ? `Trinn ${w.stage}` : `${w.price} kr`;
    const bh = 26, by = y + ch - bh - 8;
    g.fillStyle = locked || owned ? "#d6d3d1" : why ? "#fca5a5" : UI.blood;
    g.beginPath(); g.roundRect(x + 10, by, cw - 20, bh, 4); g.fill();
    text(g, label, x + cw / 2, by + 18, 14, locked || owned ? "#57534e" : "#fff", "center", true);
  }

  private renderMail(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    const mails = this.host.mails();
    g.fillStyle = "#f5f5f4"; g.fillRect(x, y, w, h);
    g.fillStyle = "#44403c"; g.fillRect(x, y, w, 44);
    text(g, "E-post", x + 16, y + 29, 20, "#fff", "left", true);
    text(g, "erling@kjelleren.no", x + w - 16, y + 28, 13, "#d6d3d1", "right");
    const listW = Math.min(320, w * 0.38), rowH = 54;
    g.fillStyle = "#e7e5e4"; g.fillRect(x, y + 44, listW, h - 74);
    mails.forEach((m, i) => {
      const ry = y + 44 + i * rowH;
      if (ry + rowH > y + h - 30) return;
      const sel = i === this.sel, unread = !this.host.isRead(m.id);
      if (sel) { g.fillStyle = "#fde68a"; g.fillRect(x, ry, listW, rowH); }
      if (unread) { g.fillStyle = UI.blood; g.beginPath(); g.arc(x + 12, ry + 20, 4, 0, Math.PI * 2); g.fill(); }
      g.save(); g.beginPath(); g.rect(x, ry, listW - 8, rowH); g.clip();
      text(g, m.from, x + 24, ry + 22, 13, "#57534e", "left", unread);
      text(g, m.subject, x + 24, ry + 42, 15, "#1c1917", "left", unread);
      g.restore();
      g.fillStyle = "#d6d3d1"; g.fillRect(x, ry + rowH - 1, listW, 1);
      this.host.addHit(x, ry, listW, rowH, () => { this.sel = i; this.host.markRead(m.id); });
    });
    const m = mails[this.sel];
    const bx = x + listW + 24, bw = w - listW - 48;
    if (!m) {
      text(g, "Ingen e-post ennå.", bx, y + 84, 16, "#57534e");
    } else {
      text(g, m.subject, bx, y + 80, 20, "#1c1917", "left", true);
      text(g, `Fra: ${m.from}`, bx, y + 104, 13, "#57534e");
      let ty = y + 140;
      for (const l of wrap(g, m.body, bw, 16)) { text(g, l, bx, ty, 16, "#1c1917"); ty += 22; }
      if (m.bonus) {
        const done = this.host.bonusDone(m.bonus.kid);
        ty += 16;
        g.fillStyle = done ? "#dcfce7" : "#fef3c7"; g.fillRect(bx, ty - 20, bw, 34);
        text(g, done ? `Bonus utført: ${m.bonus.kid} har grått.` : `Bonusoppdrag: få ${m.bonus.kid} til å grine (+${m.bonus.kr} kr, +${m.bonus.days} dager)`,
          bx + 10, ty + 2, 14, done ? "#166534" : "#92400e", "left", true);
      }
    }
    g.fillStyle = "#e7e5e4"; g.fillRect(x, y + h - 30, w, 30);
    text(g, "Piltaster: velg e-post   Esc: tilbake", x + 12, y + h - 10, 13, "#57534e");
  }

  private renderBank(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    g.fillStyle = "#fffbeb"; g.fillRect(x, y, w, h);
    g.fillStyle = "#78350f"; g.fillRect(x, y, w, 56);
    text(g, "Helvetes Sparebank", x + 20, y + 37, 22, "#fde68a", "left", true);
    text(g, "Siden år 0", x + w - 20, y + 35, 14, "#fcd34d", "right");
    const cx = x + w / 2;
    text(g, "På konto", cx, y + 110, 16, "#78350f", "center");
    text(g, `${Math.floor(this.host.bank())} kr`, cx, y + 160, 48, "#1c1917", "center", true);
    text(g, `Kontanter: ${this.host.kroner()} kr`, cx, y + 196, 16, "#57534e", "center");
    text(g, `Rente: ${Math.round(this.host.bankRate * 100)} % i minuttet. Politiet kan ikke ta pengene på konto.`, cx, y + 224, 14, "#92400e", "center");
    const bw = Math.min(220, (w - 80) / 2), bh = 44;
    BANK_BUTTONS.forEach((b, i) => {
      const bx = cx + (i % 2 === 0 ? -bw - 10 : 10), by = y + 256 + Math.floor(i / 2) * (bh + 14);
      const sel = i === this.sel;
      g.fillStyle = b.kr > 0 ? "#78350f" : "#a16207";
      g.beginPath(); g.roundRect(bx, by, bw, bh, 5); g.fill();
      if (sel) { g.strokeStyle = "#facc15"; g.lineWidth = 4; g.stroke(); }
      text(g, b.label, bx + bw / 2, by + 28, 16, "#fff", "center", true);
      this.host.addHit(bx, by, bw, bh, () => this.pick(i));
    });
    g.fillStyle = "#fef3c7"; g.fillRect(x, y + h - 30, w, 30);
    text(g, this.msg || "Piltaster: velg   Enter: utfør   Esc: tilbake", x + 12, y + h - 10, 13, this.msg ? "#78350f" : "#92400e", "left", !!this.msg);
  }
}
