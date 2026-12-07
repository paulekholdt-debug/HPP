// The game: the loop, the scenes (intro, the world, the prank scene, game over), the dialogs.
import {
  ADULTS, HELP, KIDS, MISSIONS, PRANKS, SPRITES, STEAL_CANDY,
  type AdultDef, type Item, type KidDef, type PrankDef,
} from "./content";
import {
  MOOD_COLORS, TILE, box, coin, drawMood, drawPerson, drawTile, eye, ghost, hourglass, text, walkFrame, wrap, type Dir,
} from "./draw";
import { Cutscene } from "./cutscene";
import { Music } from "./music";
import { sfx } from "./sfx";
import { CHALK, buildOffice, buildStreet, isSolid, type Spot, type TileMap } from "./map";
import {
  DAYS_PER_SOUL, GLAD, MOODS, START, STAGES, addSoul, addSuspicion, caught, formatLifetime, kidCried, lowerMood, passTime, stage,
  type Stats,
} from "./state";

type Scene = "intro" | "cutscene" | "world" | "prank" | "gameover";

interface Person {
  name: string;
  sprite: number;
  x: number;
  y: number;
  dir: Dir;
  moving: boolean;
  anim: number;
}

interface Kid extends Person {
  def: KidDef;
  mood: number;
  cryTimer: number;
  candy: boolean;
  target: { x: number; y: number };
  wait: number;
}

interface Adult extends Person {
  def: AdultDef;
  pathI: number;
  lookI: number;
  wait: number;
  sees: boolean;
}

interface Choice {
  label: string;
  disabled?: boolean;
  act: () => void;
}

interface Dialog {
  title: string;
  lines: string[];
  choices: Choice[];
  sel: number;
  style?: "devil" | "future";
}

interface PrankState {
  kid: Kid;
  options: (PrankDef | "flee")[];
  sel: number;
  log: string[];
  rounds: number | null;
  guardian: string | null;
  ended: boolean;
  cried: boolean;
  propGone: boolean;
}

interface Hit {
  x: number;
  y: number;
  w: number;
  h: number;
  fn: () => void;
}

const SPEED = 4.2;
const CONE_LENGTH = 4.5;
const CONE_HALF_ANGLE = 0.6;
const CRY_SECONDS = 60;
/** Suspicion when the adult turns round and sees you. */
const CAUGHT_SUSPICION = 15;

const DIRS: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

export class Game {
  private g: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private S = 3;
  private keys = new Set<string>();
  private pressed = new Set<string>();
  private hits: Hit[] = [];

  private scene: Scene = "intro";
  private cutscene: Cutscene | null = null;
  private music = new Music(import.meta.env.BASE_URL);
  private stats: Stats = { ...START };
  private items = new Set<Item>();
  private missionIdx = 0;
  private missionActive = false;
  private missionCount = 0;
  private kevin = { hired: false, morale: 0, krT: 0, soulT: 0, warned: false };
  private lastStage = 1;

  private street = buildStreet();
  private office = buildOffice();
  private where: "street" | "office" = "office";
  private player: Person = { name: "Erling", sprite: SPRITES.erling, x: 7.5, y: 5.6, dir: "down", moving: false, anim: 0 };
  private kids: Kid[] = [];
  private adults: Adult[] = [];

  private dialog: Dialog | null = null;
  private prank: PrankState | null = null;
  private toasts: { text: string; t: number }[] = [];
  private seenToast = 0;
  private boom: { x: number; y: number; vx: number; vy: number; c: string; life: number }[] = [];
  private flash = 0;
  private time = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext("2d")!;
    this.reset();
    this.resize();
    addEventListener("resize", () => this.resize());
    addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
    });
    addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const hit = this.hits.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      hit?.fn();
    });
  }

  private reset(): void {
    this.stats = { ...START };
    this.items.clear();
    this.missionIdx = 0;
    this.missionActive = false;
    this.missionCount = 0;
    this.kevin = { hired: false, morale: 0, krT: 0, soulT: 0, warned: false };
    this.lastStage = 1;
    this.where = "office";
    Object.assign(this.player, { x: 7.5, y: 5.6, dir: "down", moving: false });
    this.kids = KIDS.map((def) => ({
      name: def.name, sprite: def.sprite, x: def.x, y: def.y, dir: "down" as Dir, moving: false, anim: 0,
      def, mood: GLAD, cryTimer: 0, candy: true, target: { x: def.x, y: def.y }, wait: Math.random() * 3,
    }));
    this.adults = ADULTS.map((def) => ({
      name: def.name, sprite: def.sprite, x: def.path[0].x, y: def.path[0].y, dir: def.looks?.[0] ?? "right",
      moving: false, anim: 0, def, pathI: 0, lookI: 0, wait: 2 + Math.random() * 2, sees: false,
    }));
    this.dialog = null;
    this.prank = null;
    this.toasts = [];
    this.boom = [];
  }

  private resize(): void {
    const dpr = devicePixelRatio || 1;
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.g.imageSmoothingEnabled = false;
    this.S = Math.min(4, Math.max(2, Math.floor(Math.min(this.w / (TILE * 22), this.h / (TILE * 14)))));
  }

  start(): void {
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.tick(dt);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /** One step of the game. Also used by tests in the browser console (dev only): game.tick(0.05). */
  tick(dt: number): void {
    this.update(dt);
    this.render();
    this.pressed.clear();
  }

  // ---------- input helpers ----------

  private hit(...ks: string[]): boolean {
    return ks.some((k) => this.pressed.has(k));
  }

  private confirm(): boolean {
    return this.hit("enter", "e", " ");
  }

  private toast(s: string): void {
    this.toasts.push({ text: s, t: 4 });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  // ---------- update ----------

  private update(dt: number): void {
    this.time += dt;
    this.toasts.forEach((t) => (t.t -= dt));
    this.toasts = this.toasts.filter((t) => t.t > 0);
    this.music.want(this.scene === "world" || this.scene === "prank");
    if (this.scene !== "cutscene" && this.hit("m")) this.music.toggle();

    if (this.scene === "intro") {
      if (this.confirm()) {
        // Enter is the click the browser needs before it plays sound.
        this.cutscene = new Cutscene(import.meta.env.BASE_URL);
        this.scene = "cutscene";
      }
      return;
    }
    if (this.scene === "cutscene") {
      this.cutscene!.update(dt, this.pressed);
      if (this.cutscene!.done) {
        this.cutscene = null;
        this.scene = "world";
        this.toast("Telefonen ringer. Gå bort til den røde telefonen og trykk E.");
        sfx("phone", 0.5);
      }
      return;
    }
    if (this.scene === "gameover") {
      this.updateBoom(dt);
      if (this.hit("enter")) { this.reset(); this.scene = "intro"; }
      return;
    }
    if (this.dialog) { this.updateDialog(); return; }

    this.updateClock(dt);
    if (this.scene === "prank") this.updatePrank();
    else this.updateWorld(dt);
  }

  private updateClock(dt: number): void {
    this.stats = passTime(this.stats, dt);
    for (const k of this.kids) {
      if (k.cryTimer > 0) {
        k.cryTimer -= dt;
        if (k.cryTimer <= 0) { k.mood = GLAD; k.candy = true; }
      }
    }
    if (this.kevin.hired) {
      const kv = this.kevin;
      kv.krT += dt;
      kv.soulT += dt;
      kv.morale -= dt;
      if (kv.krT >= 8) { kv.krT = 0; this.stats = { ...this.stats, kroner: this.stats.kroner + 2 }; }
      if (kv.soulT >= 40) {
        kv.soulT = 0;
        this.stats = addSoul(this.stats);
        this.toast("Kevin fikk en unge til å grine. +1 sjel.");
      }
      if (kv.morale < 60 && !kv.warned) {
        kv.warned = true;
        this.toast("Kevin: «Sjef, jeg vet ikke om dette er greit.» Gi ham lønnsøkning på kontoret.");
      }
      if (kv.morale <= 0) {
        kv.hired = false;
        this.toast("Kevin har sluttet. Han skal begynne i speideren.");
      }
    }
    const st = stage(this.stats.sjeler);
    if (st > this.lastStage) {
      this.lastStage = st;
      this.toast(`Trinn ${st}: ${STAGES[st - 1].navn}! Rekrutteringen på kontoret er åpen.`);
    }
    if (this.stats.dager <= 0) this.gameOver();
  }

  private updateWorld(dt: number): void {
    const p = this.player;
    let dx = 0, dy = 0;
    if (this.keys.has("arrowleft") || this.keys.has("a")) dx -= 1;
    if (this.keys.has("arrowright") || this.keys.has("d")) dx += 1;
    if (this.keys.has("arrowup") || this.keys.has("w")) dy -= 1;
    if (this.keys.has("arrowdown") || this.keys.has("s")) dy += 1;
    this.move(p, dx, dy, SPEED, dt);

    if (this.where === "street") {
      for (const k of this.kids) this.updateKid(k, dt);
      for (const a of this.adults) this.updateAdult(a, dt);
      const watcher = this.adults.find((a) => a.sees);
      if (watcher) {
        this.stats = addSuspicion(this.stats, 14 * dt);
        if (this.time - this.seenToast > 5) { this.seenToast = this.time; this.toast(`${watcher.name} ser deg!`); }
      } else this.stats = addSuspicion(this.stats, -1.5 * dt);
      if (this.stats.mistanke >= 100) { this.getCaught(); return; }
    }

    if (this.hit("e", " ", "enter")) {
      const near = this.nearest();
      if (near?.kind === "kid") this.startPrank(near.kid);
      else if (near?.kind === "spot") this.useSpot(near.spot);
    }
  }

  private map(): TileMap {
    return this.where === "street" ? this.street.map : this.office.map;
  }

  private move(p: Person, dx: number, dy: number, speed: number, dt: number): void {
    p.moving = dx !== 0 || dy !== 0;
    if (!p.moving) { p.anim = 0; return; }
    if (Math.abs(dx) > Math.abs(dy)) p.dir = dx < 0 ? "left" : "right";
    else p.dir = dy < 0 ? "up" : "down";
    const len = Math.hypot(dx, dy);
    const sx = (dx / len) * speed * dt, sy = (dy / len) * speed * dt;
    const m = this.map();
    const free = (x: number, y: number) =>
      !isSolid(m, x - 0.3, y - 0.25) && !isSolid(m, x + 0.3, y - 0.25) && !isSolid(m, x - 0.3, y - 0.02) && !isSolid(m, x + 0.3, y - 0.02);
    if (free(p.x + sx, p.y)) p.x += sx;
    if (free(p.x, p.y + sy)) p.y += sy;
    p.anim += dt;
  }

  private updateKid(k: Kid, dt: number): void {
    if (k.mood === 0) { k.moving = false; k.dir = "down"; return; }
    const dx = k.target.x - k.x, dy = k.target.y - k.y;
    if (Math.hypot(dx, dy) < 0.05) {
      k.moving = false;
      k.dir = "down";
      k.wait -= dt;
      if (k.wait <= 0) {
        k.wait = 2 + Math.random() * 4;
        k.target = { x: k.def.x + (Math.random() - 0.5) * 1.4, y: k.def.y + (Math.random() - 0.5) * 0.6 };
      }
      return;
    }
    this.move(k, dx, dy, 1.1, dt);
    if (!k.moving) k.target = { x: k.x, y: k.y };
  }

  private updateAdult(a: Adult, dt: number): void {
    const path = a.def.path;
    if (path.length === 1) {
      a.moving = false;
      a.wait -= dt;
      if (a.wait <= 0 && a.def.looks) {
        a.lookI = (a.lookI + 1) % a.def.looks.length;
        a.dir = a.def.looks[a.lookI];
        a.wait = 2 + Math.random() * 2.5;
      }
    } else {
      const t = path[a.pathI];
      const dx = t.x - a.x, dy = t.y - a.y;
      if (Math.hypot(dx, dy) < 0.08) {
        a.moving = false;
        a.wait -= dt;
        if (a.wait <= 0) { a.pathI = (a.pathI + 1) % path.length; a.wait = 1.5 + Math.random() * 2; }
      } else {
        this.move(a, dx, dy, 1.6, dt);
      }
    }
    a.sees = this.inCone(a, this.player);
  }

  private inCone(a: Person, p: Person): boolean {
    const [fx, fy] = DIRS[a.dir];
    const dx = p.x - a.x, dy = (p.y - 0.4) - (a.y - 0.4);
    const dist = Math.hypot(dx, dy);
    if (dist > CONE_LENGTH || dist < 0.01) return dist < 0.01;
    const angle = Math.acos((dx * fx + dy * fy) / dist);
    return angle < CONE_HALF_ANGLE;
  }

  private nearest(): { kind: "kid"; kid: Kid; d: number } | { kind: "spot"; spot: Spot; d: number } | null {
    const p = this.player;
    let best: { kind: "kid"; kid: Kid; d: number } | { kind: "spot"; spot: Spot; d: number } | null = null;
    if (this.where === "street") {
      for (const k of this.kids) {
        const d = Math.hypot(k.x - p.x, k.y - p.y);
        if (d < 1.5 && (!best || d < best.d)) best = { kind: "kid", kid: k, d };
      }
    }
    const spots = this.where === "street" ? this.street.spots : this.office.spots;
    for (const s of spots) {
      const d = Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y);
      if (d < 1.45 && (!best || d < best.d)) best = { kind: "spot", spot: s, d };
    }
    return best;
  }

  private getCaught(): void {
    this.stats = caught(this.stats);
    sfx("caught", 0.8);
    this.where = "office";
    Object.assign(this.player, { x: 7.5, y: 7.6, dir: "up" });
    this.openDialog("Politiet tok deg", [
      "Mistanken ble for stor. Noen ringte politiet.",
      "Etter tre timers avhør slapp du ut. Men du mistet halvparten av pengene og 60 dager livstid.",
    ]);
  }

  private gameOver(): void {
    this.scene = "gameover";
    this.dialog = null;
    this.prank = null;
    this.flash = 1;
    const colors = ["#facc15", "#f97316", "#ef4444", "#fde68a", "#ffffff"];
    this.boom = Array.from({ length: 160 }, (_, i) => {
      const a = Math.random() * Math.PI * 2, v = 150 + Math.random() * 600;
      return { x: this.w / 2, y: this.h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: colors[i % colors.length], life: 1 + Math.random() };
    });
  }

  private updateBoom(dt: number): void {
    this.flash = Math.max(0, this.flash - dt * 1.5);
    for (const b of this.boom) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.97; b.vy *= 0.97; b.life -= dt; }
    this.boom = this.boom.filter((b) => b.life > 0);
  }

  // ---------- spots and dialogs ----------

  private openDialog(title: string, lines: string[], choices: Choice[] = [], style?: Dialog["style"]): void {
    if (choices.length === 0) choices = [{ label: "OK", act: () => {} }];
    this.dialog = { title, lines, choices, sel: choices.findIndex((c) => !c.disabled), style };
  }

  private updateDialog(): void {
    const d = this.dialog!;
    const step = (by: number) => {
      for (let i = 1; i <= d.choices.length; i++) {
        const n = (d.sel + by * i + d.choices.length * 10) % d.choices.length;
        if (!d.choices[n].disabled) { d.sel = n; return; }
      }
    };
    if (this.hit("arrowdown", "s")) step(1);
    if (this.hit("arrowup", "w")) step(-1);
    if (this.hit("escape")) { this.dialog = null; return; }
    if (this.confirm()) this.choose(d, d.sel);
  }

  private choose(d: Dialog, i: number): void {
    const c = d.choices[i];
    if (!c || c.disabled) return;
    this.dialog = null;
    c.act();
  }

  private useSpot(s: Spot): void {
    const close = { label: "Lukk", act: () => {} };
    switch (s.id) {
      case "office":
        this.where = "office";
        Object.assign(this.player, { x: 7.5, y: 7.6, dir: "up" });
        break;
      case "exit":
        this.where = "street";
        Object.assign(this.player, { x: 40.5, y: 30.2, dir: "down" });
        break;
      case "kiosk":
        this.openDialog("Kiosken", ["Stengt. Det henger en lapp i vinduet: «Godteritjuv i området. Vær på vakt.»"]);
        break;
      case "shop": {
        const has = this.items.has("nal");
        this.openDialog("Lager: kjøp utstyr", [`Du har ${this.stats.kroner} kr.`], [
          {
            label: has ? "Nål på stang (har)" : "Nål på stang: 20 kr",
            disabled: has || this.stats.kroner < 20,
            act: () => {
              this.stats = { ...this.stats, kroner: this.stats.kroner - 20 };
              this.items.add("nal");
              this.toast("Du kjøpte nål på stang. Ballonger og fotballer, pass dere.");
            },
          },
          { label: "Grønnsåpe (kommer snart)", disabled: true, act: () => {} },
          { label: "Sjokolade (kommer snart)", disabled: true, act: () => {} },
          close,
        ]);
        break;
      }
      case "phone": this.phone(); break;
      case "hire": this.hire(); break;
      case "ads":
        this.openDialog("Reklamebyrå", ["Låst til trinn 4 (Landet).", "Her kan du senere kjøpe kampanjer som «Julenissen finnes ikke»."]);
        break;
    }
  }

  private phone(): void {
    const m = MISSIONS[this.missionIdx];
    if (this.missionActive && m) {
      this.openDialog("Djevelen", [`«${this.missionCount} av ${m.need}. Jeg venter.»`], [], "devil");
    } else if (m) {
      this.openDialog("Djevelen", [`«${m.text}»`, `Belønning: ${m.days} dager livstid og ${m.kr} kr.`], [
        { label: "Ja, sjef.", act: () => { this.missionActive = true; this.missionCount = 0; } },
      ], "devil");
    } else {
      this.openDialog("Djevelen", ["«Ingen flere oppdrag i denne versjonen. Men jeg følger med.»"], [], "devil");
    }
  }

  private hire(): void {
    const need = STAGES[1].sjeler;
    if (stage(this.stats.sjeler) < 2) {
      this.openDialog("Rekruttering", [`Låst. Åpner på trinn 2 (Nabolaget): ${need} sjeler. Du har ${this.stats.sjeler}.`]);
    } else if (!this.kevin.hired) {
      this.openDialog("Rekruttering", ["Kevin, 15. Gjør hva som helst for penger.", "Han stjeler godteri og får unger til å grine mens du gjør andre ting: 2 kr hvert 8. sekund og en sjel hvert 40. sekund."], [
        {
          label: "Ansett Kevin: 50 kr",
          disabled: this.stats.kroner < 50,
          act: () => {
            this.stats = { ...this.stats, kroner: this.stats.kroner - 50 };
            this.kevin = { hired: true, morale: 180, krT: 0, soulT: 0, warned: false };
            this.toast("Kevin er ansatt. Han er allerede ute og jobber.");
          },
        },
        { label: "Lukk", act: () => {} },
      ]);
    } else {
      this.openDialog("Rekruttering", [`Kevin jobber. Samvittigheten hans holder i ${Math.ceil(this.kevin.morale)} sekunder til.`], [
        {
          label: "Gi Kevin lønnsøkning: 30 kr",
          disabled: this.stats.kroner < 30,
          act: () => {
            this.stats = { ...this.stats, kroner: this.stats.kroner - 30 };
            this.kevin.morale = 180;
            this.kevin.warned = false;
            this.toast("Kevin: «Takk, sjef. Jeg glemte helt at jeg hadde samvittighet.»");
          },
        },
        { label: "Lukk", act: () => {} },
      ]);
    }
  }

  // ---------- the prank scene ----------

  private startPrank(k: Kid): void {
    if (k.mood === 0) { this.toast(`${k.name} griner allerede. Gi det et minutt.`); return; }
    const guardian = this.adults.find((a) => a.name === k.def.guardian) ?? null;
    if (guardian && this.inCone(guardian, k)) {
      this.stats = addSuspicion(this.stats, 5);
      this.toast(`${guardian.name} følger med på ${k.name}. Vent til ${guardian.name.toLowerCase()} ser bort.`);
      return;
    }
    k.moving = false;
    k.dir = "down";
    const options: (PrankDef | "flee")[] = [...PRANKS[k.def.prop]];
    if (k.candy) options.push(STEAL_CANDY);
    options.push("flee");
    this.prank = {
      kid: k, options, sel: 0,
      log: [`${k.name} (${k.def.age}) ${introLine(k.def.prop)}`, "Velg hva du gjør. Hvert valg gjør humøret dårligere; hvert valg kan brukes én gang."],
      rounds: guardian ? 1 + Math.floor(Math.random() * 3) : null,
      guardian: guardian?.name ?? null,
      ended: false,
      cried: false,
      propGone: false,
    };
    this.scene = "prank";
  }

  private updatePrank(): void {
    const pr = this.prank!;
    if (pr.ended) {
      if (this.confirm()) this.endPrank();
      return;
    }
    const n = pr.options.length;
    if (this.hit("arrowdown", "s", "arrowup", "w", "arrowright", "d", "arrowleft", "a")) sfx("blip", 0.4);
    if (this.hit("arrowdown", "s")) pr.sel = (pr.sel + 2) % n;
    if (this.hit("arrowup", "w")) pr.sel = (pr.sel - 2 + n) % n;
    if (this.hit("arrowright", "d")) pr.sel = (pr.sel + 1) % n;
    if (this.hit("arrowleft", "a")) pr.sel = (pr.sel - 1 + n) % n;
    if (this.hit("escape")) { this.flee(); return; }
    if (this.confirm()) this.doPrank(pr.sel);
  }

  private flee(): void {
    this.prank = null;
    this.scene = "world";
  }

  private doPrank(i: number): void {
    const pr = this.prank!;
    const o = pr.options[i];
    if (o === "flee") { this.flee(); return; }
    if (o.needs && !this.items.has(o.needs)) { pr.log = ["Det trenger du nål på stang til. Kjøp den på lageret i kjelleren.", ""]; return; }
    const k = pr.kid;
    const before = k.mood;
    k.mood = lowerMood(k.mood, o.dmg);
    const change = `Humør: ${MOODS[before]} → ${MOODS[k.mood]}${o.kr ? `. Du tar ${o.kr} kr` : ""}.`;
    if (o.kr) this.stats = { ...this.stats, kroner: this.stats.kroner + o.kr };
    if (o === STEAL_CANDY) k.candy = false;
    if (o.takesProp) pr.propGone = true;
    if (o.sound) sfx(o.sound);
    if (o.kr) sfx("coin", 0.6);
    pr.options = pr.options.filter((x) => x !== o); // each prank once a visit
    pr.sel = 0;
    if (k.mood === 0) {
      const kr = 2 + Math.floor(Math.random() * 5);
      this.stats = kidCried(this.stats, kr);
      sfx("cry", 0.8);
      setTimeout(() => sfx("soul", 0.8), 1200);
      k.cryTimer = CRY_SECONDS;
      pr.log = [o.text, `${k.name} griner! Du får ${kr + (o.kr ?? 0)} kr, én sjel og ${DAYS_PER_SOUL} dager mer å leve.`];
      pr.ended = true;
      pr.cried = true;
      this.countMission();
      return;
    }
    pr.log = [o.text, `${change} ${MOODS[k.mood]} er ikke nok: ${k.name} må grine.`];
    if (pr.rounds !== null) {
      pr.rounds--;
      if (pr.rounds <= 0) {
        k.mood = Math.min(GLAD, k.mood + 1);
        this.stats = addSuspicion(this.stats, CAUGHT_SUSPICION);
        sfx("caught", 0.7);
        pr.log = [o.text, `${pr.guardian} snur seg og ser deg! «Hva driver du med?» Du stikker av. +${CAUGHT_SUSPICION} mistanke, og ${k.name} blir trøstet.`];
        pr.ended = true;
      }
    }
  }

  private endPrank(): void {
    const pr = this.prank!;
    this.flee();
    if (pr.cried) {
      const f = pr.kid.def.future;
      this.openDialog("30 år senere ...", [f[Math.floor(Math.random() * f.length)], "", "Ding. En sjel til helvete. +45 dager livstid."], [], "future");
    }
  }

  private countMission(): void {
    if (!this.missionActive) return;
    const m = MISSIONS[this.missionIdx];
    this.missionCount++;
    if (this.missionCount >= m.need) {
      this.missionActive = false;
      this.missionIdx++;
      this.stats = { ...this.stats, dager: this.stats.dager + m.days, kroner: this.stats.kroner + m.kr };
      this.toast(`Djevelen: «Godt jobbet.» +${m.days} dager og ${m.kr} kr. Telefonen ringer igjen.`);
      sfx("coin");
      sfx("phone", 0.5);
    }
  }

  // ---------- render ----------

  private render(): void {
    const g = this.g;
    this.hits = [];
    g.clearRect(0, 0, this.w, this.h);
    if (this.scene === "intro") return this.renderIntro();
    if (this.scene === "cutscene") {
      this.cutscene!.render(g, this.w, this.h);
      this.hits.push({ x: 0, y: 0, w: this.w, h: this.h, fn: () => { this.pressed.add("enter"); } });
      return;
    }
    if (this.scene === "gameover") return this.renderGameOver();
    if (this.scene === "prank") this.renderPrank();
    else this.renderWorld();
    this.renderHud();
    this.renderToasts();
    if (this.dialog) this.renderDialog(this.dialog);
  }

  private renderWorld(): void {
    const g = this.g, S = this.S, ts = TILE * S;
    const m = this.map();
    const p = this.player;
    const mapW = m.w * ts, mapH = m.h * ts;
    const top = 44;
    const viewH = this.h - top;
    const cx = mapW <= this.w ? (mapW - this.w) / 2 : clamp(p.x * ts - this.w / 2, 0, mapW - this.w);
    const cy = mapH <= viewH ? (mapH - viewH) / 2 - top : clamp(p.y * ts - viewH / 2, 0, mapH - viewH) - top;
    g.fillStyle = this.where === "office" ? "#111827" : "#2f5d2a";
    g.fillRect(0, 0, this.w, this.h);

    const x0 = Math.max(0, Math.floor(cx / ts)), x1 = Math.min(m.w - 1, Math.floor((cx + this.w) / ts));
    const y0 = Math.max(0, Math.floor(cy / ts)), y1 = Math.min(m.h - 1, Math.floor((cy + this.h) / ts));
    const sx = (x: number) => Math.round(x * ts - cx), sy = (y: number) => Math.round(y * ts - cy);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawTile(g, m.ground[y * m.w + x], sx(x), sy(y), ts);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawTile(g, m.obj[y * m.w + x], sx(x), sy(y), ts);

    const people: { y: number; draw: () => void }[] = [];
    if (this.where === "street") {
      const emma = this.kids.find((k) => k.def.prop === "kritt");
      if (emma) drawTile(g, CHALK, sx(emma.def.x - 0.5), sy(emma.def.y - 0.2), ts);
      for (const a of this.adults) this.drawCone(a, sx, sy, ts);
      for (const k of this.kids) people.push({ y: k.y, draw: () => this.drawKid(k, sx, sy, ts) });
      for (const a of this.adults) people.push({ y: a.y, draw: () => this.drawPersonAt(a, sx, sy, ts) });
    }
    people.push({ y: p.y, draw: () => this.drawPersonAt(p, sx, sy, ts) });
    people.sort((a, b) => a.y - b.y).forEach((o) => o.draw());

    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawTile(g, m.over[y * m.w + x], sx(x), sy(y), ts);

    if (this.where === "street") {
      for (const k of this.kids) {
        drawMood(g, k.mood, sx(k.x), sy(k.y) - ts * 1.05, Math.max(2, S - 0.5));
        text(g, k.name, sx(k.x), sy(k.y) + 14, 12, "#fff", "center", true);
      }
      for (const a of this.adults) {
        if (a.sees) text(g, "!", sx(a.x), sy(a.y) - ts * 1.05, 26, "#ef4444", "center", true);
        text(g, a.name, sx(a.x), sy(a.y) + 14, 11, "#e5e7eb", "center");
      }
    } else {
      const phoneRinging = !this.missionActive && this.missionIdx < MISSIONS.length;
      if (phoneRinging && Math.floor(this.time * 3) % 2 === 0) text(g, "!", sx(2.8), sy(5.9), 28, "#facc15", "center", true);
      const at: Record<string, [number, number, CanvasTextAlign]> = {
        shop: [0.5, 1.45, "center"], phone: [0.5, 1.5, "center"], hire: [0.5, 1.5, "center"],
        ads: [-0.15, 0.6, "right"], exit: [0.5, -0.25, "center"],
      };
      for (const s of this.office.spots) {
        const locked = (s.id === "hire" && stage(this.stats.sjeler) < 2) || s.id === "ads";
        const [ox, oy, align] = at[s.id] ?? [0.5, 1.4, "center"];
        text(g, `${locked ? "[låst] " : ""}${s.label}`, sx(s.x + ox), sy(s.y + oy), 12, locked ? "#9ca3af" : "#fde68a", align, true);
      }
    }

    const near = this.nearest();
    if (near && !this.dialog) {
      const label = near.kind === "kid" ? (near.kid.mood === 0 ? `${near.kid.name} griner` : `Gjør ugagn mot ${near.kid.name}`) : near.spot.label;
      const s = `[E] ${label}`;
      g.font = "700 16px system-ui, sans-serif";
      const w = g.measureText(s).width + 32;
      box(g, this.w / 2 - w / 2, this.h - 70, w, 40);
      text(g, s, this.w / 2, this.h - 44, 16, "#facc15", "center", true);
    }
    text(g, HELP, 12, this.h - 10, 12, "rgba(255,255,255,.7)");
  }

  private drawPersonAt(p: Person, sx: (x: number) => number, sy: (y: number) => number, ts: number): void {
    const frame = walkFrame(p.moving, p.anim);
    drawPerson(this.g, p.sprite, p.dir, frame, sx(p.x), sy(p.y), ts);
  }

  private drawKid(k: Kid, sx: (x: number) => number, sy: (y: number) => number, ts: number): void {
    const g = this.g, px = ts / TILE;
    const x = sx(k.x), y = sy(k.y);
    const size = ts * 0.85;
    const frame = walkFrame(k.moving, k.anim);
    drawPerson(g, k.sprite, k.dir, frame, x, y, size);
    if (k.mood === 0 && Math.floor(this.time * 4) % 2 === 0) {
      g.fillStyle = "#60a5fa";
      g.fillRect(x - 3 * px, y - size + 7 * px, px, 3 * px);
      g.fillRect(x + 2 * px, y - size + 7 * px, px, 3 * px);
    }
    if (k.mood > 0) drawProp(g, k.def.prop, x + (k.def.prop === "ballong" ? 9 : 5) * px, y - 4 * px, px);
  }

  private drawCone(a: Adult, sx: (x: number) => number, sy: (y: number) => number, ts: number): void {
    const g = this.g;
    const [fx, fy] = DIRS[a.dir];
    const base = Math.atan2(fy, fx);
    const ox = sx(a.x), oy = sy(a.y - 0.4);
    g.beginPath();
    g.moveTo(ox, oy);
    g.arc(ox, oy, CONE_LENGTH * ts, base - CONE_HALF_ANGLE, base + CONE_HALF_ANGLE);
    g.closePath();
    g.fillStyle = a.sees ? "rgba(239,68,68,.28)" : "rgba(253,224,71,.22)";
    g.fill();
  }

  private renderHud(): void {
    const g = this.g, s = this.stats;
    g.fillStyle = "rgba(17,24,39,.92)";
    g.fillRect(0, 0, this.w, 44);
    let x = 18;
    const item = (draw: () => void, label: string, color = "#f9fafb") => {
      draw();
      text(g, label, x + 16, 28, 16, color, "left", true);
      g.font = "700 16px system-ui, sans-serif";
      x += 16 + g.measureText(label).width + 28;
    };
    item(() => coin(g, x + 4, 22, 9), `${s.kroner} kr`);
    item(() => ghost(g, x + 4, 22, 10), `${s.sjeler} sjeler`);
    item(() => hourglass(g, x + 4, 22, 10), `Livstid: ${formatLifetime(s.dager)}`, s.dager < 60 ? "#f87171" : "#f9fafb");
    eye(g, x + 4, 22, 10);
    text(g, "Mistanke", x + 20, 28, 16, "#f9fafb", "left", true);
    x += 100;
    g.fillStyle = "#374151"; g.beginPath(); g.roundRect(x, 15, 140, 14, 4); g.fill();
    g.fillStyle = s.mistanke > 70 ? "#ef4444" : "#facc15";
    g.beginPath(); g.roundRect(x, 15, Math.max(4, 1.4 * s.mistanke), 14, 4); g.fill();
    x += 160;
    const st = stage(s.sjeler);
    if (x + 260 < this.w) {
      const m = MISSIONS[this.missionIdx];
      const job = this.missionActive && m ? `   Oppdrag: ${this.missionCount}/${m.need}` : "";
      text(g, `Trinn ${st}: ${STAGES[st - 1].navn}${job}`, this.w - 18, 28, 15, "#fca5a5", "right", true);
    }
  }

  private renderToasts(): void {
    const g = this.g;
    this.toasts.forEach((t, i) => {
      const lines = wrap(g, t.text, Math.min(560, this.w - 60), 15);
      const h = 14 + lines.length * 20;
      const y = 56 + i * (h + 8);
      g.globalAlpha = Math.min(1, t.t * 2);
      box(g, this.w / 2 - Math.min(300, this.w / 2 - 20), y, Math.min(600, this.w - 40), h, "#9ca3af");
      lines.forEach((l, j) => text(g, l, this.w / 2, y + 24 + j * 20, 15, "#f9fafb", "center"));
      g.globalAlpha = 1;
    });
  }

  private renderDialog(d: Dialog): void {
    const g = this.g;
    g.fillStyle = "rgba(0,0,0,.5)";
    g.fillRect(0, 0, this.w, this.h);
    const W = Math.min(560, this.w - 40);
    const lines = d.lines.flatMap((l) => (l === "" ? [""] : wrap(g, l, W - 48, 17)));
    const H = 70 + lines.length * 24 + d.choices.length * 42 + 20;
    const x = (this.w - W) / 2, y = Math.max(60, (this.h - H) / 2);
    const border = d.style === "devil" ? "#ef4444" : d.style === "future" ? "#d6b37a" : "#facc15";
    const fill = d.style === "devil" ? "rgba(69,10,10,.97)" : d.style === "future" ? "rgba(41,32,20,.97)" : "rgba(17,24,39,.97)";
    box(g, x, y, W, H, border, fill);
    text(g, d.title, x + 24, y + 38, 20, border, "left", true);
    lines.forEach((l, i) => text(g, l, x + 24, y + 72 + i * 24, 17, "#f9fafb"));
    d.choices.forEach((c, i) => {
      const by = y + 72 + lines.length * 24 + 6 + i * 42;
      const sel = i === d.sel;
      box(g, x + 20, by, W - 40, 34, sel ? border : "#4b5563", sel ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.03)");
      text(g, `${sel ? "> " : ""}${c.label}`, x + 34, by + 23, 16, c.disabled ? "#6b7280" : sel ? border : "#f9fafb", "left", sel);
      this.hits.push({ x: x + 20, y: by, w: W - 40, h: 34, fn: () => this.choose(d, i) });
    });
  }

  private renderPrank(): void {
    const g = this.g, pr = this.prank!, k = pr.kid;
    const W = this.w, H = this.h;
    const bottom = Math.max(150, Math.min(190, H * 0.28));
    const floorY = H - bottom;
    const big = Math.min(W, H) / 4.2;
    // background: sky, a strip of the place, ground
    g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, W, H);
    const t = 64;
    const back = k.def.place === "skolegard" ? 72 : 28;
    const floor = k.def.place === "park" ? 28 : k.def.place === "skolegard" ? 109 : 36;
    for (let x = 0; x < W; x += t) {
      drawTile(g, back, x, floorY - big * 1.9, t);
      drawTile(g, back, x, floorY - big * 1.9 + t, t);
      for (let y = floorY - big * 1.9 + 2 * t; y < floorY; y += t) drawTile(g, floor, x, y, t);
    }
    if (k.def.place === "park") { drawTile(g, 232, 40, floorY - big * 2.4, t * 2); drawTile(g, 259, 40, floorY - big * 2.4 + 2 * t, t * 2); }
    // the kid, big
    const kx = W * 0.68, ky = floorY - big * 0.25;
    if (k.def.prop === "kritt" && !pr.propGone) drawTile(g, CHALK, kx - big * 0.3, ky - big * 0.35, big * 0.9);
    drawPerson(g, k.sprite, "down", 0, kx, ky, big);
    const px = big / TILE;
    if (!pr.propGone) drawProp(g, k.def.prop, kx + 5 * px, ky - 4 * px, px);
    if (k.mood <= 1) {
      g.fillStyle = "#60a5fa";
      const drop = (Math.floor(this.time * 6) % 4) * px;
      g.fillRect(kx - 3 * px, ky - big + 7 * px + drop, px, 2 * px);
      g.fillRect(kx + 2 * px, ky - big + 7 * px + drop, px, 2 * px);
    }
    // Erling from behind
    drawPerson(g, SPRITES.erling, "up", 0, W * 0.27, floorY + big * 0.15, big * 1.35);

    // info box
    const bw = Math.min(420, W - 40);
    const goal = wrap(g, `Mål: få ${k.name} til å grine (humør helt ned). Da får du en sjel, penger og ${DAYS_PER_SOUL} dager mer å leve.`, bw - 40, 14);
    const watch = pr.guardian === null
      ? ["Ingen voksne ser på. Du har god tid."]
      : pr.ended ? [] : wrap(g, `${pr.guardian} ser bort, men snur seg om ${pr.rounds} ${pr.rounds === 1 ? "handling" : "handlinger"}. Ser ${pr.guardian.toLowerCase()} deg: +${CAUGHT_SUSPICION} mistanke.`, bw - 40, 14);
    const bh = 84 + (goal.length + watch.length) * 19;
    box(g, 20, 64, bw, bh, "#f9fafb");
    text(g, `${k.name}, ${k.def.age} år`, 40, 96, 21, "#fff", "left", true);
    drawMood(g, k.mood, 20 + bw - 34, 104, 3);
    text(g, "Humør", 40, 128, 14, "#d1d5db");
    // the mood bar: one block per step, the empty ones show how far is left
    const bx = 100, bwid = bw - 190, step = bwid / GLAD;
    for (let i = 0; i < GLAD; i++) {
      g.fillStyle = i < k.mood ? MOOD_COLORS[k.mood] : "#374151";
      g.beginPath(); g.roundRect(bx + i * step, 116, step - 4, 16, 4); g.fill();
    }
    text(g, MOODS[k.mood], bx + bwid + 8, 129, 14, "#fff", "left", true);
    let ly = 156;
    for (const l of goal) { text(g, l, 40, ly, 14, "#e5e7eb"); ly += 19; }
    for (const l of watch) { text(g, l, 40, ly, 14, "#fde047"); ly += 19; }

    // menu
    g.fillStyle = "rgba(17,24,39,.96)"; g.fillRect(0, floorY, W, bottom);
    g.fillStyle = "#facc15"; g.fillRect(0, floorY, W, 3);
    const split = W < 760 ? 0 : W * 0.42;
    const logW = split ? split - 40 : W - 40;
    const logLines = pr.log.filter(Boolean).flatMap((l, i) => wrap(g, l, logW, 17).map((s) => ({ s, i })));
    logLines.slice(0, split ? 5 : 2).forEach((l, j) => text(g, l.s, 24, floorY + 34 + j * 24, 17, l.i === 0 ? "#f9fafb" : "#fca5a5"));
    if (pr.ended) {
      text(g, "Trykk Enter for å fortsette", W - 24, H - 24, 16, "#facc15", "right", true);
      this.hits.push({ x: 0, y: floorY, w: W, h: bottom, fn: () => this.endPrank() });
      return;
    }
    const ox = split ? split : 20, oy = floorY + (split ? 18 : 70);
    const cw = (W - ox - 20) / 2 - 8, ch = split ? 34 : 30;
    pr.options.forEach((o, i) => {
      const x = ox + (i % 2) * (cw + 16), y = oy + Math.floor(i / 2) * (ch + 8);
      const sel = i === pr.sel;
      const missing = o !== "flee" && o.needs && !this.items.has(o.needs);
      const label = o === "flee" ? "Gå din vei" : o.label;
      const effect = o === "flee" ? "ingen straff" : missing ? "trenger nål" : `-${o.dmg} humør${o.kr ? `, +${o.kr} kr` : ""}`;
      box(g, x, y, cw, ch, sel ? "#facc15" : "#4b5563", sel ? "rgba(250,204,21,.1)" : "rgba(255,255,255,.04)");
      text(g, `${sel ? "> " : ""}${label}`, x + 12, y + ch / 2 + 6, 15, missing ? "#6b7280" : sel ? "#facc15" : "#f9fafb", "left", sel);
      text(g, effect, x + cw - 10, y + ch / 2 + 5, 12, missing ? "#6b7280" : o === "flee" ? "#9ca3af" : "#fca5a5", "right");
      this.hits.push({ x, y, w: cw, h: ch, fn: () => { pr.sel = i; this.doPrank(i); } });
    });
  }

  private renderIntro(): void {
    const g = this.g, W = this.w, H = this.h;
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#1c0606"); grad.addColorStop(1, "#4a0d0d");
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    const cw = Math.min(640, W - 48);
    let y = Math.max(70, H / 2 - 230);
    text(g, "PAKTEN", W / 2, y, 64, "#ef4444", "center", true);
    y += 30;
    text(g, "(arbeidstittel)", W / 2, y, 14, "#fca5a5", "center");
    y += 44;
    for (const l of wrap(g, "Erling har tolv måneder igjen å leve. Han har tenkt å gjøre noe med det.", cw, 18)) {
      text(g, l, W / 2, y, 18, "#fde68a", "center"); y += 26;
    }
    y += 6;
    text(g, "Skru på lyden.", W / 2, y, 16, "#fca5a5", "center"); y += 20;
    drawPerson(g, SPRITES.erling, "down", 0, W / 2, y + 70, 64);
    if (Math.floor(this.time * 2) % 2 === 0) text(g, "Trykk Enter for å begynne", W / 2, y + 120, 20, "#fff", "center", true);
    this.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => { this.pressed.add("enter"); } });
  }

  private renderGameOver(): void {
    const g = this.g, W = this.w, H = this.h;
    g.fillStyle = "#1c0606"; g.fillRect(0, 0, W, H);
    for (const b of this.boom) { g.globalAlpha = Math.min(1, b.life); g.fillStyle = b.c; g.fillRect(b.x - 4, b.y - 4, 8, 8); }
    g.globalAlpha = 1;
    if (this.flash > 0) { g.fillStyle = `rgba(255,247,237,${this.flash})`; g.fillRect(0, 0, W, H); }
    text(g, "Tiden er ute", W / 2, H / 2 - 40, 52, "#ef4444", "center", true);
    text(g, "Djevelen kom for å hente Erling.", W / 2, H / 2 + 6, 20, "#fde68a", "center");
    text(g, `Du fikk ${this.stats.grat} unger til å grine og samlet ${this.stats.sjeler} sjeler.`, W / 2, H / 2 + 38, 18, "#fde68a", "center");
    text(g, "Trykk Enter for å prøve igjen", W / 2, H / 2 + 90, 18, "#fff", "center", true);
    this.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => { this.pressed.add("enter"); } });
  }
}

function introLine(prop: KidDef["prop"]): string {
  switch (prop) {
    case "kritt": return "tegner en regnbue med kritt.";
    case "is": return "spiser is. Den har tre kuler.";
    case "ballong": return "har en rød ballong. Den er helt ny.";
    case "fotball": return "trikser med fotballen sin.";
  }
}

function drawProp(g: CanvasRenderingContext2D, prop: KidDef["prop"], x: number, y: number, px: number): void {
  if (prop === "is") {
    g.fillStyle = "#d97706"; g.beginPath(); g.moveTo(x - 2 * px, y - 4 * px); g.lineTo(x + 2 * px, y - 4 * px); g.lineTo(x, y + px); g.fill();
    g.fillStyle = "#fbcfe8"; g.fillRect(x - 2 * px, y - 7 * px, 4 * px, 3 * px);
  } else if (prop === "ballong") {
    g.strokeStyle = "#e5e7eb"; g.lineWidth = Math.max(1, px / 2);
    g.beginPath(); g.moveTo(x, y - 2 * px); g.lineTo(x + px, y - 14 * px); g.stroke();
    g.fillStyle = "#ef4444"; g.beginPath(); g.ellipse(x + px, y - 18 * px, 4 * px, 5 * px, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fca5a5"; g.fillRect(x - px, y - 21 * px, px, 2 * px);
  } else if (prop === "fotball") {
    g.fillStyle = "#f9fafb"; g.beginPath(); g.arc(x, y + 2 * px, 3 * px, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#111"; g.fillRect(x - px / 2, y + 1.5 * px, px, px);
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
