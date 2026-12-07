// Plays an animation from src/script.ts (the opening or a part of the ending): places drawn on the canvas, voices, subtitles.
// Enter or space skips a line, Esc skips it all, M turns the sound off and on.
import { SPRITES } from "./content";
import { TILE, drawPerson, drawTile, text, wrap, type Dir } from "./draw";
import { Track, sfx } from "./sfx";
import { settings } from "./settings";
import { DEVIL, DEVIL_COLORS, SPEAKERS, type Place, type Speaker, type Step } from "./script";

export class Cutscene {
  done = false;
  private i = -1;
  private t = 0;
  private audio = new Map<string, HTMLAudioElement>();
  private playing: HTMLAudioElement | null = null;
  private ended = false;
  private failed = false;
  private place: Place = "doctor";
  private placeT = 0;
  private devil = 0; // 0 = not there, 1 = fully up
  private devilGone = false;
  private signed = 0; // 0..1 how much of the name is written
  private shake = 0;
  private flash = 0;
  private time = 0;
  private muted = false;
  /** The music: eerie in the cellar, then big when the devil comes. */
  private eerie = new Track("kjeller", 0.3);
  private epic = new Track("djevel", 0.4);
  private smoke: { x: number; y: number; r: number; life: number }[] = [];

  /** `devilThere`: the scene starts in the cellar with the devil already up (the second part of the ending). */
  constructor(base: string, private script: Step[], devilThere = false) {
    if (devilThere) { this.devil = 1; this.place = "cellar"; this.epic.fade(true); }
    for (const s of script) if (s.kind !== "card") { this.place = s.place; break; }
    for (const s of script) {
      if (s.kind !== "line") continue;
      const a = new Audio(`${base}audio/intro/${s.audio}.mp3`);
      a.preload = "auto";
      this.audio.set(s.audio, a);
    }
    this.next();
  }

  private get step(): Step | undefined {
    return this.script[this.i];
  }

  private next(): void {
    this.playing?.pause();
    this.playing = null;
    // a skipped event still leaves the scene as it would have
    const was = this.step;
    if (was?.kind === "event" && was.name === "summon") this.devil = 1;
    if (was?.kind === "event" && was.name === "sign") this.signed = 1;
    if (was?.kind === "event" && was.name === "vanish") this.devilGone = true;
    this.i++;
    this.t = 0;
    const s = this.step;
    if (!s) { this.finish(); return; }
    const after = this.script[this.i + 1];
    if (s.kind === "card" && after && after.kind !== "card" && after.place === "cellar") this.eerie.fade(true);
    if (s.kind === "event" && !this.muted) sfx(s.name === "summon" ? "summon" : s.name === "sign" ? "scribble" : "vanish", 0.8);
    if (s.kind === "event" && s.name === "summon") { this.eerie.fade(false); this.epic.fade(true); }
    if (s.kind === "card" && !after) this.epic.fade(false); // the last card: the music dies away
    if (s.kind !== "card" && s.place !== this.place) { this.place = s.place; this.placeT = 0; }
    if (s.kind === "line") {
      const a = this.audio.get(s.audio)!;
      this.ended = false;
      this.failed = false;
      a.currentTime = 0;
      a.muted = this.muted;
      a.volume = settings.voice;
      a.onended = () => (this.ended = true);
      a.play().catch(() => (this.failed = true));
      this.playing = a;
    }
    if (s.kind === "event" && s.name === "summon") { this.shake = 1.6; this.flash = 0.8; }
    if (s.kind === "event" && s.name === "vanish") { this.flash = 1; this.shake = 0.6; }
  }

  skipAll(): void {
    this.playing?.pause();
    this.finish();
  }

  private finish(): void {
    this.eerie.stop();
    this.epic.stop();
    this.done = true;
  }

  update(dt: number, pressed: Set<string>): void {
    if (this.done) return;
    this.time += dt;
    this.t += dt;
    this.placeT += dt;
    this.eerie.update(dt, this.muted);
    this.epic.update(dt, this.muted);
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt * 1.2);
    for (const p of this.smoke) { p.y -= 30 * dt; p.r += 14 * dt; p.life -= dt * 0.5; }
    this.smoke = this.smoke.filter((p) => p.life > 0);

    if (pressed.has("m")) {
      this.muted = !this.muted;
      if (this.playing) this.playing.muted = this.muted;
    }
    if (pressed.has("escape")) { this.skipAll(); return; }

    const s = this.step!;
    if (s.kind === "event") {
      const k = Math.min(1, this.t / s.seconds);
      if (s.name === "summon") {
        this.devil = Math.max(0, (k - 0.25) / 0.75);
        if (Math.random() < 0.6) this.puff();
      }
      if (s.name === "sign") this.signed = k;
      if (s.name === "vanish") {
        if (k > 0.15) this.devilGone = true;
        if (k < 0.4 && Math.random() < 0.8) this.puff();
      }
    }

    const skip = pressed.has("enter") || pressed.has(" ");
    if (skip || this.finished(s)) this.next();
  }

  private finished(s: Step): boolean {
    if (s.kind === "card" || s.kind === "event") return this.t >= s.seconds;
    if (this.failed) return this.t >= 1.2 + s.text.length * 0.06; // no sound: give time to read
    return (this.ended && this.t > 0.35) || this.t > 20;
  }

  private puff(): void {
    this.smoke.push({ x: (Math.random() - 0.5) * 1.6, y: 0, r: 6 + Math.random() * 10, life: 1 });
  }

  // ---------- drawing ----------

  render(g: CanvasRenderingContext2D, W: number, H: number): void {
    const s = this.step;
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    if (!s) return;
    if (s.kind === "card") {
      const a = Math.min(1, this.t * 2, (s.seconds - this.t) * 2);
      g.globalAlpha = Math.max(0, a);
      text(g, s.text, W / 2, H / 2, Math.min(30, W / 22), "#e5e7eb", "center", true);
      g.globalAlpha = 1;
      this.hint(g, W, H);
      return;
    }
    g.save();
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 14 * this.shake);
    if (this.place === "doctor") this.drawDoctor(g, W, H, s);
    else this.drawCellar(g, W, H, s);
    g.restore();
    if (this.flash > 0) { g.fillStyle = `rgba(254,226,226,${Math.min(1, this.flash)})`; g.fillRect(0, 0, W, H); }
    const fade = Math.max(0, 1 - this.placeT * 1.5);
    if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
    if (s.kind === "line") this.subtitle(g, W, H, s.who, s.text);
    this.hint(g, W, H);
  }

  private talking(who: Speaker): number {
    const s = this.step;
    if (!s || s.kind !== "line" || s.who !== who) return 0;
    if (this.ended || this.failed) return 0;
    return Math.abs(Math.sin(this.time * 14)) * 0.6;
  }

  private sizes(W: number, H: number, floor = 0.7) {
    const big = Math.min(W * 0.28, H * 0.34);
    return { big, p: big / TILE, floorY: H * floor };
  }

  private person(g: CanvasRenderingContext2D, sprite: number, dir: Dir, x: number, y: number, size: number, who?: Speaker): void {
    const bob = who ? this.talking(who) * (size / TILE) : 0;
    drawPerson(g, sprite, dir, 0, x, y - bob, size);
  }

  private drawDoctor(g: CanvasRenderingContext2D, W: number, H: number, s: Step): void {
    const { big, p, floorY } = this.sizes(W, H);
    g.fillStyle = "#cfe3dc"; g.fillRect(0, 0, W, floorY);
    g.fillStyle = "#9fbfb3"; g.fillRect(0, floorY - p * 2, W, p * 2);
    const t = Math.max(32, Math.round(p * 8));
    for (let x = 0; x < W; x += t) for (let y = floorY; y < H; y += t) drawTile(g, 109, x, y, t);
    // window
    const wx = W * 0.72, wy = H * 0.1, ww = W * 0.2, wh = H * 0.24;
    g.fillStyle = "#f8fafc"; g.fillRect(wx - p, wy - p, ww + 2 * p, wh + 2 * p);
    g.fillStyle = "#9ad0f5"; g.fillRect(wx, wy, ww, wh);
    g.fillStyle = "#f8fafc"; g.fillRect(wx + ww / 2 - p / 2, wy, p, wh);
    // x-ray on a light box
    const lx = W * 0.08, ly = H * 0.12, lw = W * 0.16, lh = H * 0.22;
    g.fillStyle = "#1f2937"; g.fillRect(lx, ly, lw, lh);
    g.strokeStyle = "#e5e7eb"; g.lineWidth = Math.max(2, p * 0.8);
    g.beginPath();
    g.moveTo(lx + lw / 2, ly + lh * 0.15); g.lineTo(lx + lw / 2, ly + lh * 0.9);
    for (let k = 0; k < 4; k++) {
      const yy = ly + lh * (0.25 + k * 0.14);
      g.moveTo(lx + lw * 0.2, yy + lh * 0.04); g.quadraticCurveTo(lx + lw / 2, yy - lh * 0.06, lx + lw * 0.8, yy + lh * 0.04);
    }
    g.stroke();
    g.fillStyle = "#ef4444"; g.beginPath(); g.arc(lx + lw * 0.62, ly + lh * 0.42, p * 1.4, 0, Math.PI * 2); g.fill();
    // diploma
    g.fillStyle = "#a16207"; g.fillRect(W * 0.45, H * 0.12, W * 0.1, H * 0.12);
    g.fillStyle = "#fef3c7"; g.fillRect(W * 0.45 + p, H * 0.12 + p, W * 0.1 - 2 * p, H * 0.12 - 2 * p);

    // the doctor behind the desk, in a white coat
    const dx = W * 0.66, dy = floorY - big * 0.3;
    this.person(g, SPRITES.bald, "down", dx, dy, big, "lege");
    const bob = this.talking("lege") * p;
    g.fillStyle = "#f8fafc"; // the white coat, open at the front
    g.fillRect(dx - 5 * p, dy - bob - 8.5 * p, 3.5 * p, 5 * p);
    g.fillRect(dx + 1.5 * p, dy - bob - 8.5 * p, 3.5 * p, 5 * p);
    g.fillStyle = "#60a5fa"; g.fillRect(dx + 2.5 * p, dy - bob - 8 * p, p, 2 * p);
    // desk
    g.fillStyle = "#7c4a21"; g.fillRect(W * 0.5, floorY - big * 0.5, W * 0.36, big * 0.5);
    g.fillStyle = "#a16207"; g.fillRect(W * 0.49, floorY - big * 0.55, W * 0.38, big * 0.08);
    g.fillStyle = "#111827"; g.fillRect(W * 0.76, floorY - big * 0.95, big * 0.4, big * 0.32);
    g.fillStyle = "#374151"; g.fillRect(W * 0.76 + big * 0.17, floorY - big * 0.63, big * 0.06, big * 0.08);
    g.fillStyle = "#f8fafc"; g.fillRect(W * 0.56, floorY - big * 0.6, big * 0.3, big * 0.05);

    // Erling in a chair
    const ex = W * 0.3;
    g.fillStyle = "#4b5563"; g.fillRect(ex - 7 * p, floorY - 14 * p, 3 * p, 14 * p);
    g.fillStyle = "#6b7280"; g.fillRect(ex - 7 * p, floorY - 6 * p, 13 * p, 2 * p);
    const jump = s.kind === "line" && s.audio === "l04" && this.t < 0.6 ? Math.sin((this.t / 0.6) * Math.PI) * 4 * p : 0;
    this.person(g, SPRITES.erling, "right", ex, floorY - jump, big, "erling");
  }

  private drawCellar(g: CanvasRenderingContext2D, W: number, H: number, s: Step): void {
    const { big, p, floorY } = this.sizes(W, H, 0.6); // higher floor: the pentagram stays above the subtitles
    const flicker = 0.85 + Math.sin(this.time * 9) * 0.05 + Math.sin(this.time * 23) * 0.04;
    g.fillStyle = "#2a2433"; g.fillRect(0, 0, W, floorY);
    g.strokeStyle = "#221c2b"; g.lineWidth = Math.max(1, p * 0.4);
    const bh = p * 3, bw = p * 7;
    for (let y = 0, row = 0; y < floorY; y += bh, row++) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      for (let x = (row % 2) * bw / 2; x < W; x += bw) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + bh); g.stroke(); }
    }
    g.fillStyle = "#3f3a45"; g.fillRect(0, floorY, W, H - floorY);
    // little window with the moon
    g.fillStyle = "#0f172a"; g.fillRect(W * 0.12, H * 0.08, W * 0.12, H * 0.1);
    g.fillStyle = "#e5e7eb"; g.beginPath(); g.arc(W * 0.2, H * 0.12, p * 1.6, 0, Math.PI * 2); g.fill();
    // mattress
    g.fillStyle = "#78716c"; g.fillRect(W * 0.02, floorY + p * 2, W * 0.16, p * 4);
    g.fillStyle = "#d6d3d1"; g.fillRect(W * 0.02, floorY + p * 2, W * 0.04, p * 4);

    // the pentagram and its candles
    const cx = W * 0.66, cy = floorY + (H - floorY) * 0.35, rx = big * 0.85, ry = big * 0.22;
    const glow = this.devil > 0 && !this.devilGone ? 0.55 : 0.25;
    const grad = g.createRadialGradient(cx, cy, 4, cx, cy, rx * 1.6);
    grad.addColorStop(0, `rgba(239,68,68,${glow})`); grad.addColorStop(1, "rgba(239,68,68,0)");
    g.fillStyle = grad; g.fillRect(cx - rx * 2, cy - rx * 2, rx * 4, rx * 4);
    g.strokeStyle = "#dc2626"; g.lineWidth = Math.max(2, p * 0.6);
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
    const pts = [0, 1, 2, 3, 4].map((k) => {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
      return [cx + Math.cos(a) * rx * 0.92, cy + Math.sin(a) * ry * 0.92] as const;
    });
    g.beginPath();
    [0, 2, 4, 1, 3, 0].forEach((k, j) => (j ? g.lineTo(pts[k][0], pts[k][1]) : g.moveTo(pts[k][0], pts[k][1])));
    g.stroke();
    for (const [x, y] of pts) {
      g.fillStyle = "#f5f5f4"; g.fillRect(x - p, y - 4 * p, 2 * p, 4 * p);
      const f = 1 + Math.sin(this.time * 17 + x) * 0.25;
      g.fillStyle = "#f97316"; g.beginPath(); g.ellipse(x, y - 5 * p, p * 0.9, p * 1.6 * f, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fde047"; g.beginPath(); g.ellipse(x, y - 4.8 * p, p * 0.45, p * 0.9 * f, 0, 0, Math.PI * 2); g.fill();
    }

    // the devil rises out of the pentagram
    if (this.devil > 0 && !this.devilGone) this.drawDevil(g, cx, cy, p * 1.25);

    // smoke
    for (const sm of this.smoke) {
      g.fillStyle = `rgba(120,113,108,${sm.life * 0.5})`;
      g.beginPath(); g.arc(cx + sm.x * rx, cy + sm.y, sm.r * p * 0.3, 0, Math.PI * 2); g.fill();
    }

    // Erling with his flea-market book
    const ex = W * 0.27;
    this.person(g, SPRITES.erling, "right", ex, floorY + (H - floorY) * 0.3, big, "erling");
    g.fillStyle = "#7c2d12"; g.fillRect(ex + 4 * p, floorY + (H - floorY) * 0.3 - 8 * p, 4 * p, 3 * p);
    g.fillStyle = "#fde68a"; g.fillRect(ex + 4.5 * p, floorY + (H - floorY) * 0.3 - 7.5 * p, 3 * p, p * 0.5);

    // the contract
    const st = this.step;
    const showContract = (st?.kind === "event" && st.name === "sign") || (st?.kind === "line" && ["l17", "l18", "l19", "l20"].includes(st.audio));
    if (showContract && !this.devilGone) this.drawContract(g, (ex + cx) / 2, floorY - big * 0.35, p);

    // darkness around the edges, the candles flicker
    const v = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.2, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(0,0,0,${0.75 * flicker})`);
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    void s;
  }

  private drawDevil(g: CanvasRenderingContext2D, cx: number, cy: number, p: number): void {
    const h = DEVIL.length * p, w = 16 * p;
    const bob = Math.sin(this.time * 2) * p * 0.6;
    const top = cy - h + (1 - this.devil) * h + bob;
    g.save();
    g.beginPath(); g.rect(cx - w, cy - h * 1.5, w * 2, h * 1.5); g.clip();
    // tail
    g.strokeStyle = "#dc2626"; g.lineWidth = p * 0.9;
    const sway = Math.sin(this.time * 3) * p * 2;
    g.beginPath(); g.moveTo(cx + 5 * p, top + 15 * p);
    g.quadraticCurveTo(cx + 11 * p, top + 18 * p + sway, cx + 9 * p, top + 10 * p + sway);
    g.stroke();
    g.fillStyle = "#dc2626";
    g.beginPath(); g.moveTo(cx + 8 * p, top + 9 * p + sway); g.lineTo(cx + 10.5 * p, top + 8.5 * p + sway); g.lineTo(cx + 9.5 * p, top + 11 * p + sway); g.fill();
    const talk = this.talking("djevel");
    DEVIL.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const c = row[x];
        if (c === ".") continue;
        g.fillStyle = DEVIL_COLORS[c];
        const dy = y === 8 && talk > 0.3 ? p * 0.5 : 0; // the grin opens when he talks
        g.fillRect(Math.round(cx - w / 2 + x * p), Math.round(top + y * p + dy), Math.ceil(p), Math.ceil(p));
      }
    });
    g.restore();
  }

  private drawContract(g: CanvasRenderingContext2D, x: number, y: number, p: number): void {
    const w = 12 * p, h = 15 * p;
    g.fillStyle = "#fef3c7"; g.fillRect(x - w / 2, y - h / 2, w, h);
    g.fillStyle = "#d6b37a"; g.fillRect(x - w / 2, y - h / 2, w, 2 * p); g.fillRect(x - w / 2, y + h / 2 - 2 * p, w, 2 * p);
    g.fillStyle = "#a8a29e";
    for (let k = 0; k < 4; k++) g.fillRect(x - w / 2 + 1.5 * p, y - h / 2 + (4.5 + k * 1.8) * p, w - (k === 3 ? 6 : 3) * p, p * 0.5);
    text(g, "KONTRAKT", x, y - h / 2 + 3.2 * p, Math.max(8, p * 1.3), "#7f1d1d", "center", true);
    // the signature, written bit by bit
    if (this.signed > 0) {
      g.strokeStyle = "#1d4ed8"; g.lineWidth = Math.max(1.5, p * 0.45);
      g.beginPath();
      const sx = x - w / 2 + 1.5 * p, sy = y + h / 2 - 3.5 * p, len = 8 * p * this.signed;
      for (let d = 0; d <= len; d += p * 0.3) {
        const yy = sy + Math.sin(d / (p * 0.9)) * p * 1.1;
        if (d === 0) g.moveTo(sx + d, yy); else g.lineTo(sx + d, yy);
      }
      g.stroke();
    }
  }

  private subtitle(g: CanvasRenderingContext2D, W: number, H: number, who: Speaker, s: string): void {
    const sp = SPEAKERS[who];
    const bw = Math.min(760, W - 40);
    const lines = wrap(g, s, bw - 40, 19);
    const bh = 46 + lines.length * 26;
    const x = (W - bw) / 2, y = H - bh - 40;
    g.fillStyle = "rgba(0,0,0,.72)";
    g.beginPath(); g.roundRect(x, y, bw, bh, 10); g.fill();
    text(g, sp.name, x + 20, y + 28, 15, sp.color, "left", true);
    lines.forEach((l, k) => text(g, l, x + 20, y + 54 + k * 26, 19, "#f9fafb"));
  }

  private hint(g: CanvasRenderingContext2D, W: number, H: number): void {
    text(g, `Enter: neste   Esc: hopp over   M: lyd ${this.muted ? "på" : "av"}`, W - 14, H - 12, 12, "rgba(255,255,255,.55)", "right");
  }
}
