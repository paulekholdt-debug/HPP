// The game: the loop, the scenes (intro, the world, the prank scene, game over), the dialogs.
import {
  ADULTS, BUS, CAMPAIGNS, HELP, HELPERS, ITEMS, KIDS, MAILS, MISSIONS, PRANKS, SPRITES, STEAL_CANDY, WARES,
  KIND_NAMES, NOISE_NAMES,
  type AdultDef, type HelperDef, type Item, type KidDef, type Noise, type PrankDef, type Ware,
} from "./content";
import {
  FONT, MOOD_COLORS, TILE, UI, box, coin, drawMood, drawPerson, drawTile, eye, ghost, hourglass, text, walkFrame, wrap, type Dir,
} from "./draw";
import { Cutscene } from "./cutscene";
import { Music } from "./music";
import { drawIcon } from "./icons";
import { Pc } from "./pc";
import { sfx } from "./sfx";
import {
  BARS, BOARD, CHALK, GYM_FLOOR, LOCKER, POOL_FLOOR, WALL_BARS, CELL_DOOR, TILES, buildMall, buildOffice, buildPlayground, buildPolice,
  buildPool, buildSchool, buildStreet, findPath, isSolid, type Spot, type TileMap,
} from "./map";
import { loadSettings, saveSettings, settings } from "./settings";
import { ENDING, ENDING_JOB, ENDING_NO, SCRIPT, type Step } from "./script";
import { load, save, wipe, type SaveData, type Where } from "./save";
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
  /** How well the kid knows you, 0 to 3: keeps away from you, and from 2 calls out when you come. Fades with time. */
  wary: number;
  waryT: number;
  /** The cards you have used on this kid: they hurt one step less the next time. */
  seen: string[];
}

/** Someone you hired (Kevin, Vanessa): walks to a kid on their map and teases it while you do other things. */
interface Helper {
  def: HelperDef;
  hired: boolean;
  /** Seconds of conscience left. */
  morale: number;
  warned: boolean;
  p: Person;
  target: Kid | null;
  path: { x: number; y: number }[];
  t: number;
  rest: number;
  seenToast: number;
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
  /** Esc does not close it: a choice must be made. */
  forced?: boolean;
}

interface PrankState {
  kid: Kid;
  /** Cards that came from a ware (Rema 666): each one used takes one from the stock. */
  fromWare: Map<PrankDef, Ware>;
  /** The cards in your hand: each prank once a visit. */
  options: PrankDef[];
  sel: number;
  log: string[];
  /** How closely the adult is watching, 0 to 100. At 100 they see you. null: no adult. */
  alert: number | null;
  guardian: string | null;
  /** Inside the school: adults notice more. */
  school: boolean;
  /** At least one card was played (the kid will remember you). */
  played: boolean;
  /** What you have found out about the kid. */
  knowsWeak: boolean;
  knowsTough: boolean;
  ended: boolean;
  cried: boolean;
  propGone: boolean;
  /** Numbers that float up over the kid ("-2", "+3 kr"), with the time they appeared. */
  pops: { text: string; color: string; at: number }[];
  /** The banner at the end: a title and what you got or lost. */
  result: { title: string; color: string; lines: string[] } | null;
}

interface Hit {
  x: number;
  y: number;
  w: number;
  h: number;
  fn: () => void;
}

const SPEED = 4.2;
/** Interest in the Nettbank: this share a minute. */
const BANK_RATE = 0.03;
const CONE_LENGTH = 4.5;
const CONE_LENGTH_SCHOOL = 5.5;
const CONE_HALF_ANGLE = 0.6;
const CRY_SECONDS = 60;
/** Suspicion when the adult sees you in the prank scene: on the street, in the school. */
const CAUGHT_SUSPICION = 20;
const CAUGHT_SUSPICION_SCHOOL = 35;
/** How much each noise level (quiet, some, loud) adds to the adult's attention. Inside the school it is more. */
const NOISE_ALERT = [14, 28, 48];
const SCHOOL_ALERT = 1.4;
/** Waiting for the adult to look away: attention down, but the kid cheers up a little. */
const WAIT_CALM = 35;

/** Seconds until a kid forgets you one step. */
const WARY_FADE = 90;
/** A helper's conscience: seconds after hiring or a raise. */
const MORALE = 180;

/** The tutorial: one hint at a time, each until its step is done. The clock stands still until the first card is played. */
const TUTORIAL = [
  "Telefonen ringer. Gå bort til den røde telefonen og trykk E.",
  "Gå ut døra nederst i kjelleren (E).",
  "Emma tegner med kritt oppe til venstre i gata. Gå bort til henne og trykk E. Hold deg unna de gule feltene: der ser de voksne deg.",
  "Velg et kort med piltastene og spill det med Enter. Hver unge er svak for én type (Ta, Erte, Lure) og tåler en annen. Les hintet om ungen.",
  "Bråk får den voksne til å følge med (baren oppe til høyre). Blir den full, er du tatt. V venter, men da kommer ungen seg litt.",
  "Unger som griner gir sjeler og livstid. Livstiden øverst går ned én dag hvert sekund nå. Få en unge til å grine, så ringer du djevelen igjen.",
];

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
  private helpers: Helper[] = HELPERS.map(newHelper);
  private lastStage = 1;
  /** The step of the tutorial (TUTORIAL.length: done). */
  private tut = 0;
  /** The menu (Esc): the line chosen, or null when it is closed. */
  private menu: number | null = null;

  private maps: Record<Where, { map: TileMap; spots: Spot[] }> = {
    street: buildStreet(), office: buildOffice(), school: buildSchool(), police: buildPolice(),
    lekeplass: buildPlayground(), senter: buildMall(), badet: buildPool(),
  };
  private where: Where = "office";
  /** Used-up wares in stock, by name. */
  private stock: Record<string, number> = {};
  /** Kroner in the Nettbank: grow 3 % a minute, safe from the police. */
  private bank = 0;
  private mails: string[] = [];
  private read: string[] = [];
  private bonusDone: string[] = [];
  private campaigns: string[] = [];
  private timesCaught = 0;
  private bought = 0;
  /** Took the devil's job: no end any more. */
  private hired = false;
  private saveT = 0;
  /** Seconds an adult has seen you without a break (in the school: too long and you are thrown out). */
  private seenFor = 0;
  /** Game time until the school lets you in again. */
  private schoolBan = 0;
  /** Seconds to the next ring of the phone. */
  private ringT = 0;
  /** A saved game is waiting on the start screen. */
  private saved: SaveData | null = load();
  /** What happens when the running cutscene ends. */
  private afterCutscene: (() => void) | null = null;
  private player: Person = { name: "Erling", sprite: SPRITES.erling, x: 7.5, y: 5.6, dir: "down", moving: false, anim: 0 };
  private kids: Kid[] = [];
  private adults: Adult[] = [];

  private dialog: Dialog | null = null;
  private pc: Pc | null = null;
  private prank: PrankState | null = null;
  private toasts: { text: string; t: number }[] = [];
  private seenToast = 0;
  private boom: { x: number; y: number; vx: number; vy: number; c: string; life: number }[] = [];
  private flash = 0;
  private time = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext("2d")!;
    loadSettings();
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
    this.helpers = HELPERS.map(newHelper);
    this.tut = 0;
    this.menu = null;
    this.seenFor = 0;
    this.schoolBan = 0;
    this.ringT = 0;
    this.lastStage = 1;
    this.where = "office";
    Object.assign(this.player, { x: 7.5, y: 5.6, dir: "down", moving: false });
    this.kids = KIDS.map((def) => ({
      name: def.name, sprite: def.sprite, x: def.x, y: def.y, dir: "down" as Dir, moving: false, anim: 0,
      def, mood: GLAD, cryTimer: 0, candy: true, target: { x: def.x, y: def.y }, wait: Math.random() * 3,
      wary: 0, waryT: 0, seen: [],
    }));
    this.adults = ADULTS.map((def) => ({
      name: def.name, sprite: def.sprite, x: def.path[0].x, y: def.path[0].y, dir: def.looks?.[0] ?? "right",
      moving: false, anim: 0, def, pathI: 0, lookI: 0, wait: 2 + Math.random() * 2, sees: false,
    }));
    this.stock = {};
    this.bank = 0;
    this.mails = [];
    this.read = [];
    this.bonusDone = [];
    this.campaigns = [];
    this.timesCaught = 0;
    this.bought = 0;
    this.hired = false;
    this.dialog = null;
    this.pc = null;
    this.prank = null;
    this.toasts = [];
    this.boom = [];
  }

  // ---------- saving ----------

  private snapshot(): SaveData {
    return {
      stats: { ...this.stats }, items: [...this.items], stock: { ...this.stock },
      missionIdx: this.missionIdx, missionActive: this.missionActive, missionCount: this.missionCount,
      kevin: { hired: this.helper("Kevin").hired, morale: this.helper("Kevin").morale }, lastStage: this.lastStage,
      helpers: Object.fromEntries(this.helpers.map((h) => [h.def.name, { hired: h.hired, morale: h.morale }])),
      kids: Object.fromEntries(this.kids.map((k) => [k.name, { wary: k.wary, seen: [...k.seen] }])),
      tut: this.tut,
      where: this.where, x: this.player.x, y: this.player.y, bank: this.bank,
      mails: [...this.mails], read: [...this.read], bonusDone: [...this.bonusDone], campaigns: [...this.campaigns],
      timesCaught: this.timesCaught, bought: this.bought, hired: this.hired,
    };
  }

  private restore(d: SaveData): void {
    this.reset();
    this.stats = { ...d.stats };
    this.items = new Set(d.items.filter((i): i is Item => (ITEMS as string[]).includes(i)));
    this.stock = { ...d.stock };
    this.missionIdx = Math.min(d.missionIdx, MISSIONS.length);
    this.missionActive = d.missionActive && this.missionIdx < MISSIONS.length;
    this.missionCount = d.missionCount;
    for (const h of this.helpers) {
      const saved = d.helpers?.[h.def.name] ?? (h.def.name === "Kevin" ? d.kevin : undefined);
      if (saved) Object.assign(h, { hired: saved.hired, morale: saved.morale });
    }
    for (const k of this.kids) {
      const saved = d.kids?.[k.name];
      if (saved) Object.assign(k, { wary: Math.max(0, Math.min(3, saved.wary)), seen: [...saved.seen] });
    }
    this.tut = d.tut ?? TUTORIAL.length;
    this.lastStage = d.lastStage;
    this.where = d.where;
    Object.assign(this.player, { x: d.x, y: d.y, dir: "down", moving: false });
    if (this.where === "police") {
      this.where = "street";
      Object.assign(this.player, { x: 30.5, y: 31.7 });
    }
    if (isSolid(this.map(), d.x, d.y)) {
      this.where = "office";
      Object.assign(this.player, { x: 7.5, y: 5.6 });
    }
    this.bank = d.bank;
    this.mails = [...d.mails];
    this.read = [...d.read];
    this.bonusDone = [...d.bonusDone];
    this.campaigns = [...d.campaigns];
    this.timesCaught = d.timesCaught;
    this.bought = d.bought;
    this.hired = d.hired;
  }

  /** Save now (only while playing). */
  private store(): void {
    if (this.scene === "world" || this.scene === "prank") save(this.snapshot());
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
      // Enter is the click the browser needs before it plays sound.
      if (this.saved && this.confirm()) {
        this.restore(this.saved);
        this.saved = null;
        this.scene = "world";
        this.toast("Velkommen tilbake, Erling.");
      } else if (this.hit(this.saved ? "n" : "enter", "e", " ")) {
        wipe();
        this.saved = null;
        this.reset();
        this.playCutscene(SCRIPT, false, () => {
          this.scene = "world";
          this.toast("Telefonen ringer. Gå bort til den røde telefonen og trykk E.");
          this.store();
        });
      }
      return;
    }
    if (this.scene === "cutscene") {
      this.cutscene!.update(dt, this.pressed);
      if (this.cutscene!.done) {
        this.cutscene = null;
        const after = this.afterCutscene;
        this.afterCutscene = null;
        after?.();
      }
      return;
    }
    if (this.scene === "gameover") {
      this.updateBoom(dt);
      if (this.hit("enter")) { this.reset(); this.scene = "intro"; }
      return;
    }
    if (this.dialog) { this.updateDialog(); return; }
    if (this.menu !== null) { this.updateMenu(); return; }
    if (this.pc) {
      this.pc.update();
      if (!this.pc.open) this.pc = null;
      return;
    }

    this.updateTutorial();
    this.updateClock(dt);
    if (this.scene === "prank") this.updatePrank();
    else if (this.hit("escape")) this.menu = 0;
    else this.updateWorld(dt);
  }

  // ---------- the tutorial ----------

  /** Move the tutorial on when its step is done. */
  private updateTutorial(): void {
    if (this.tut >= TUTORIAL.length) return;
    const done = [
      () => this.missionActive || this.missionIdx > 0,
      () => this.where === "street",
      () => this.scene === "prank",
      () => !!this.prank?.played || this.scene !== "prank",
      () => this.scene !== "prank",
      () => this.missionIdx > 0,
    ][this.tut]();
    if (!done) return;
    this.tut++;
    if (this.tut === TUTORIAL.length) this.toast("Opplæringen er ferdig. Esc åpner menyen med lyd og taster.");
  }

  /** The tutorial's hint now, or null. */
  private tutorialHint(): string | null {
    return this.tut < TUTORIAL.length ? TUTORIAL[this.tut] : null;
  }

  // ---------- the menu (Esc) ----------

  private menuRows(): { label: string; vol?: "music" | "sfx" | "voice"; act?: () => void }[] {
    return [
      { label: "Fortsett", act: () => { this.menu = null; } },
      { label: "Musikk", vol: "music" },
      { label: "Lydeffekter", vol: "sfx" },
      { label: "Stemmer", vol: "voice" },
      ...(this.tut < TUTORIAL.length ? [{ label: "Hopp over opplæringen", act: () => { this.tut = TUTORIAL.length; this.menu = null; } }] : []),
      { label: "Lagre og gå til start", act: () => { this.store(); this.saved = load(); this.reset(); this.scene = "intro"; } },
    ];
  }

  private updateMenu(): void {
    const rows = this.menuRows(), sel = this.menu!;
    if (this.hit("escape")) { this.menu = null; return; }
    if (this.hit("arrowdown", "s")) { this.menu = (sel + 1) % rows.length; sfx("blip", 0.4); }
    if (this.hit("arrowup", "w")) { this.menu = (sel + rows.length - 1) % rows.length; sfx("blip", 0.4); }
    const row = rows[sel];
    if (row.vol) {
      const by = this.hit("arrowright", "d") ? 0.1 : this.hit("arrowleft", "a") ? -0.1 : 0;
      if (by) this.setVolume(row.vol, settings[row.vol] + by);
    } else if (this.confirm()) row.act?.();
  }

  private setVolume(k: "music" | "sfx" | "voice", v: number): void {
    settings[k] = Math.round(Math.max(0, Math.min(1, v)) * 10) / 10;
    saveSettings();
    sfx("blip", 0.6);
  }

  private updateClock(dt: number): void {
    // the tutorial: time stands still until the first card is played
    if (this.tut > 3) this.stats = passTime(this.stats, dt);
    for (const k of this.kids) {
      if (k.cryTimer > 0) {
        k.cryTimer -= dt;
        if (k.cryTimer <= 0) { k.mood = GLAD; k.candy = true; }
      }
      if (k.wary > 0) {
        k.waryT += dt;
        if (k.waryT >= WARY_FADE) { k.wary--; k.waryT = 0; }
      }
    }
    for (const h of this.helpers) if (h.hired) this.updateHelper(h, dt);
    if (this.phoneRinging() && this.where === "office" && this.scene === "world") {
      this.ringT -= dt;
      if (this.ringT <= 0) { sfx("phone", 0.5); this.ringT = 5.5; }
    } else this.ringT = 0;
    const st = stage(this.stats.sjeler);
    if (st > this.lastStage) {
      this.lastStage = st;
      this.toast(`Trinn ${st}: ${STAGES[st - 1].navn}! ${STAGES[st - 1].opens}`);
    }
    this.bank *= 1 + BANK_RATE * (dt / 60);
    this.checkMail();
    this.saveT += dt;
    if (this.saveT >= 5) { this.saveT = 0; this.store(); }
    if (this.stats.dager <= 0) this.gameOver();
  }

  /** The phone rings while the devil has something new for you. */
  private phoneRinging(): boolean {
    const m = MISSIONS[this.missionIdx];
    if (!m || this.hired || this.missionActive) return false;
    return m.finale ? this.stats.sjeler >= m.finale : true;
  }

  // ---------- the helpers (Kevin, Vanessa) ----------

  private helper(name: string): Helper {
    return this.helpers.find((h) => h.def.name === name)!;
  }

  private updateHelper(h: Helper, dt: number): void {
    const p = h.p, area = h.def.area, m = this.maps[area].map, name = h.def.name;
    h.morale -= dt * (this.items.has("bok") ? 0.5 : 1);
    if (h.morale < 60 && !h.warned) {
      h.warned = true;
      this.toast(`${name}: «Sjef, jeg vet ikke om dette er greit.» Gi ${name} lønnsøkning på kontoret.`);
    }
    if (h.morale <= 0) {
      h.hired = false;
      this.toast(name === "Kevin" ? "Kevin har sluttet. Han skal begynne i speideren." : `${name} har sluttet. Hun skal bli dyrepasser.`);
      return;
    }
    if (h.rest > 0) { h.rest -= dt; p.moving = false; return; }
    const k = h.target;
    if (!k || k.mood === 0 || k.cryTimer > 0) {
      const free = this.kids.filter((c) => (c.def.area ?? "street") === area && c.mood > 0 && c.cryTimer <= 0);
      h.target = free.length ? free[Math.floor(Math.random() * free.length)] : null;
      h.path = h.target ? findPath(m, p, h.target) : [];
      h.t = 0;
      if (!h.target) p.moving = false;
      return;
    }
    const speed = this.items.has("sykkel") ? 5.2 : 2.6;
    const next = h.path[0];
    if (next) {
      const dx = next.x - p.x, dy = next.y - p.y;
      if (Math.hypot(dx, dy) < 0.12) { h.path.shift(); return; }
      this.move(p, dx, dy, speed, dt, m);
      return;
    }
    if (Math.hypot(k.x - p.x, k.y - p.y) > 1.6) { h.path = findPath(m, p, k); return; }
    // next to the kid: at it
    p.moving = false;
    p.dir = Math.abs(k.x - p.x) > Math.abs(k.y - p.y) ? (k.x < p.x ? "left" : "right") : (k.y < p.y ? "up" : "down");
    h.t += dt;
    const seer = this.adults.find((a) => (a.def.area ?? "street") === area && this.inCone(a, p));
    if (seer) {
      this.stats = addSuspicion(this.stats, 8);
      if (this.time - h.seenToast > 6) { h.seenToast = this.time; this.toast(`${seer.name} så ${name}! Stikker av. +8 mistanke.`); }
      h.target = null;
      h.rest = 3;
      return;
    }
    if (h.t >= 4) {
      h.t = 0;
      k.mood = lowerMood(k.mood, 1);
      if (k.mood === 0) {
        const kr = 2 + Math.floor(Math.random() * 4);
        this.stats = kidCried(this.stats, kr);
        k.cryTimer = CRY_SECONDS;
        this.toast(`${name} fikk ${k.name} til å grine. +1 sjel, +${kr} kr.`);
        h.target = null;
        h.rest = 2;
      }
    }
  }

  private checkMail(): void {
    const facts = { stage: stage(this.stats.sjeler), missionIdx: this.missionIdx, timesCaught: this.timesCaught, bought: this.bought };
    for (const m of MAILS) {
      if (this.mails.includes(m.id) || !m.when(facts)) continue;
      this.mails.push(m.id);
      if (this.mails.length > 2) { this.toast(`Ny e-post på PC-en: «${m.subject}»`); sfx("blip", 0.5); }
    }
  }

  private updateWorld(dt: number): void {
    const p = this.player;
    let dx = 0, dy = 0;
    if (this.keys.has("arrowleft") || this.keys.has("a")) dx -= 1;
    if (this.keys.has("arrowright") || this.keys.has("d")) dx += 1;
    if (this.keys.has("arrowup") || this.keys.has("w")) dy -= 1;
    if (this.keys.has("arrowdown") || this.keys.has("s")) dy += 1;
    this.move(p, dx, dy, SPEED, dt);

    if (this.watched()) {
      for (const k of this.kidsHere()) this.updateKid(k, dt);
      for (const a of this.adultsHere()) this.updateAdult(a, dt);
      const watcher = this.adultsHere().find((a) => a.sees);
      const school = this.where === "school";
      if (watcher) {
        this.seenFor += dt;
        this.stats = addSuspicion(this.stats, (school ? 40 : 22) * dt);
        if (this.time - this.seenToast > 5) {
          this.seenToast = this.time;
          this.toast(school ? `${watcher.name} ser deg! Kom deg ut av synet, ellers blir du kastet ut.` : `${watcher.name} ser deg!`);
          sfx("caught", 0.35);
        }
        if (school && this.seenFor > 1.2) { this.throwOut(watcher.name); return; }
      } else {
        this.seenFor = 0;
        this.stats = addSuspicion(this.stats, -1.5 * dt);
      }
      if (this.stats.mistanke >= 100) { this.getCaught(); return; }
    }

    if (this.hit("e", " ", "enter")) {
      const near = this.nearest();
      if (near?.kind === "kid") this.startPrank(near.kid);
      else if (near?.kind === "spot") this.useSpot(near.spot);
    }
  }

  private map(): TileMap {
    return this.maps[this.where].map;
  }

  /** Places where adults watch you (all but the office and the police station). */
  private watched(): boolean {
    return this.where !== "office" && this.where !== "police";
  }

  private kidsHere(): Kid[] {
    return this.kids.filter((k) => (k.def.area ?? "street") === this.where);
  }

  private adultsHere(): Adult[] {
    return this.adults.filter((a) => (a.def.area ?? "street") === this.where);
  }

  private move(p: Person, dx: number, dy: number, speed: number, dt: number, m = this.map()): void {
    p.moving = dx !== 0 || dy !== 0;
    if (!p.moving) { p.anim = 0; return; }
    if (Math.abs(dx) > Math.abs(dy)) p.dir = dx < 0 ? "left" : "right";
    else p.dir = dy < 0 ? "up" : "down";
    const len = Math.hypot(dx, dy);
    const sx = (dx / len) * speed * dt, sy = (dy / len) * speed * dt;
    const free = (x: number, y: number) =>
      !isSolid(m, x - 0.3, y - 0.25) && !isSolid(m, x + 0.3, y - 0.25) && !isSolid(m, x - 0.3, y - 0.02) && !isSolid(m, x + 0.3, y - 0.02);
    if (free(p.x + sx, p.y)) p.x += sx;
    if (free(p.x, p.y + sy)) p.y += sy;
    p.anim += dt;
  }

  private updateKid(k: Kid, dt: number): void {
    if (k.mood === 0) { k.moving = false; k.dir = "down"; return; }
    // a kid who knows you keeps away: walks off when you come close (but never far from its place)
    const p = this.player, near = Math.hypot(p.x - k.x, p.y - k.y);
    if (k.wary > 0 && near < 1.3 + k.wary * 0.6) {
      const ax = (k.x - p.x) / (near || 1), ay = (k.y - p.y) / (near || 1);
      const tx = clamp(k.x + ax, k.def.x - 2.5, k.def.x + 2.5), ty = clamp(k.y + ay, k.def.y - 1.5, k.def.y + 1.5);
      this.move(k, tx - k.x, ty - k.y, 1.2 + 0.5 * k.wary, dt);
      k.target = { x: k.x, y: k.y };
      return;
    }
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

  private coneLength(a: Person): number {
    return "def" in a && (a as Adult).def.area === "school" ? CONE_LENGTH_SCHOOL : CONE_LENGTH;
  }

  private inCone(a: Person, p: Person): boolean {
    const [fx, fy] = DIRS[a.dir];
    const dx = p.x - a.x, dy = (p.y - 0.4) - (a.y - 0.4);
    const dist = Math.hypot(dx, dy);
    if (dist > this.coneLength(a) || dist < 0.01) return dist < 0.01;
    const angle = Math.acos((dx * fx + dy * fy) / dist);
    return angle < CONE_HALF_ANGLE;
  }

  private nearest(): { kind: "kid"; kid: Kid; d: number } | { kind: "spot"; spot: Spot; d: number } | null {
    const p = this.player;
    let best: { kind: "kid"; kid: Kid; d: number } | { kind: "spot"; spot: Spot; d: number } | null = null;
    if (this.watched()) {
      for (const k of this.kidsHere()) {
        const d = Math.hypot(k.x - p.x, k.y - p.y);
        if (d < 1.5 && (!best || d < best.d)) best = { kind: "kid", kid: k, d };
      }
    }
    const spots = this.maps[this.where].spots;
    for (const s of spots) {
      const d = Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y);
      if (d < 1.45 && (!best || d < best.d)) best = { kind: "spot", spot: s, d };
    }
    return best;
  }

  /** An adult in the school saw you: out on the street, more suspicion, the door shut for a while. */
  private throwOut(by: string): void {
    this.where = "street";
    this.seenFor = 0;
    Object.assign(this.player, { x: 37.5, y: 7.7, dir: "down", moving: false });
    this.stats = addSuspicion(this.stats, 15);
    this.schoolBan = this.time + 30;
    sfx("caught", 0.8);
    this.openDialog("Kastet ut", [`${by}: «Hva gjør du her inne? Ut!»`, "+15 mistanke. Skoledøra er stengt for deg i 30 sekunder."]);
  }

  /** Full suspicion: the police take you to the station. You wake up in the cell; the interview decides the price. */
  private getCaught(): void {
    this.timesCaught++;
    sfx("caught", 0.8);
    this.where = "police";
    this.seenFor = 0;
    this.setCell(true);
    Object.assign(this.player, { x: 2.5, y: 3.2, dir: "right", moving: false });
    const lawyer = 40;
    const lie = () => {
      if (Math.random() < 0.5) {
        this.stats = { ...this.stats, dager: Math.max(0, this.stats.dager - 30), mistanke: 50 };
        this.release(["Betjenten: «En hyggelig onkel? ... Greit. Men vi følger med på deg.»", "-30 dager livstid. Mistanken er fortsatt 50."]);
      } else {
        this.stats = { ...this.stats, kroner: 0, dager: Math.max(0, this.stats.dager - 90), mistanke: 40 };
        this.release(["Betjenten: «Du har is på buksa og krittstøv på hendene. Prøv igjen.»", "Du mistet alle kontantene og 90 dager livstid."]);
      }
    };
    this.openDialog("Avhør", [
      "Mistanken ble for stor. Noen ringte politiet, og nå sitter du på glattcelle.",
      "Betjenten: «Hva har du å si til ditt forsvar?»",
    ], [
      {
        label: "Tilstå alt (halvparten av kontantene og 60 dager)",
        act: () => {
          this.stats = caught(this.stats);
          this.release(["Betjenten: «Takk for ærligheten. Det koster deg likevel.»", "Du mistet halvparten av kontantene og 60 dager livstid."]);
        },
      },
      { label: "Lyv: «Jeg er bare en hyggelig onkel» (50 % sjanse)", act: lie },
      {
        label: `Ring advokat: ${lawyer} kr fra Nettbanken`,
        disabled: this.bank < lawyer,
        act: () => {
          this.bank -= lawyer;
          this.stats = { ...this.stats, dager: Math.max(0, this.stats.dager - 20), mistanke: 20 };
          this.release(["Advokaten snakker i tjue minutter. Ingen forstår noe. Du er fri.", `-${lawyer} kr fra banken, -20 dager livstid.`]);
        },
      },
    ]);
    this.dialog!.forced = true;
  }

  /** After the interview: the cell door opens. */
  private release(lines: string[]): void {
    this.setCell(false);
    this.openDialog("Du er fri", [...lines, "", "Celledøra er åpen. Gå ut døra nederst."]);
    this.store();
  }

  private cellLocked(): boolean {
    const m = this.maps.police.map;
    return m.solid[CELL_DOOR.y * m.w + CELL_DOOR.x];
  }

  private setCell(locked: boolean): void {
    const m = this.maps.police.map, i = CELL_DOOR.y * m.w + CELL_DOOR.x;
    m.obj[i] = locked ? BARS : -1;
    m.solid[i] = locked;
  }

  private gameOver(): void {
    wipe();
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

  // ---------- the ending ----------

  private playCutscene(script: Step[], devilThere: boolean, after: () => void): void {
    this.cutscene = new Cutscene(import.meta.env.BASE_URL, script, devilThere);
    this.afterCutscene = after;
    this.scene = "cutscene";
  }

  private startEnding(): void {
    this.store();
    this.playCutscene(ENDING, false, () => {
      this.scene = "world";
      this.openDialog("Djevelen venter på svar", ["Fast stilling i helvete, for alltid. Eller tolv vanlige måneder, og så er det slutt."], [
        {
          label: "Ta jobben",
          act: () => this.playCutscene(ENDING_JOB, true, () => {
            this.hired = true;
            this.missionIdx = MISSIONS.length;
            this.missionActive = false;
            this.scene = "world";
            this.stats = { ...this.stats, dager: this.stats.dager + 3650 };
            this.openDialog("Slutt (nesten)", [
              "Erling ble mellomleder i helvete. Han fikk ti år ekstra som signeringsbonus.",
              `Han fikk ${this.stats.grat} unger til å grine og samlet ${this.stats.sjeler} sjeler.`,
              "Du kan spille videre så lenge du vil.",
            ]);
            this.store();
          }),
        },
        {
          label: "Riv kontrakten",
          act: () => this.playCutscene(ENDING_NO, true, () => {
            wipe();
            this.reset();
            this.scene = "intro";
          }),
        },
      ], "devil");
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
    if (this.hit("escape") && !d.forced) { this.dialog = null; return; }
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
      case "school":
        if (this.time < this.schoolBan) {
          this.openDialog("Skoledøra", [`Rektor står i døra og ser på deg. Prøv igjen om ${Math.ceil(this.schoolBan - this.time)} sekunder.`]);
        } else if (stage(this.stats.sjeler) < 2) {
          this.openDialog("Skoledøra", [`Låst. Åpner på trinn 2 (Nabolaget): ${STAGES[1].sjeler} sjeler. Du har ${this.stats.sjeler}.`]);
        } else {
          this.where = "school";
          Object.assign(this.player, { x: 1.6, y: 2.8, dir: "right" });
        }
        break;
      case "police":
        this.openDialog("Politistasjonen", ["Betjenten bak disken ser opp. «Skal du tilstå noe?»", "Du går fort videre."]);
        break;
      case "leavePolice":
        if (this.cellLocked()) break;
        this.where = "street";
        Object.assign(this.player, { x: 30.5, y: 31.7, dir: "down" });
        break;
      case "leaveSchool":
        this.where = "street";
        Object.assign(this.player, { x: 37.5, y: 7.7, dir: "down" });
        break;
      case "bus": this.bus(); break;
      case "busBack":
        this.where = "street";
        Object.assign(this.player, { x: 26.5, y: 12.7, dir: "down" });
        break;
      case "kiosk":
        this.openDialog("Kiosken", ["Stengt. Det henger en lapp i vinduet: «Godteritjuv i området. Vær på vakt.»"]);
        break;
      case "pc": this.openPc(); break;
      case "phone": this.phone(); break;
      case "hire": this.hire(); break;
      case "ads": this.ads(); break;
    }
  }

  /** The bus stop on the street: to the playground, the shopping centre, the swimming hall, each from its stage. */
  private bus(): void {
    const st = stage(this.stats.sjeler);
    this.openDialog("Bussholdeplassen", ["Bussen går hvert minutt. Den er alltid tom. Sjåføren har horn."], [
      ...BUS.map((b) => ({
        label: st >= b.stage ? b.name : `${b.name} (trinn ${b.stage}: ${STAGES[b.stage - 1].sjeler} sjeler)`,
        disabled: st < b.stage,
        act: () => {
          this.where = b.area;
          Object.assign(this.player, { x: b.at.x, y: b.at.y, dir: "up", moving: false });
          this.toast(`${b.name}.`);
        },
      })),
      { label: "Lukk", act: () => {} },
    ]);
  }

  private ads(): void {
    if (stage(this.stats.sjeler) < 3) {
      this.openDialog("Reklamebyrå", [`Låst. Åpner på trinn 3 (Byen): ${STAGES[2].sjeler} sjeler. Du har ${this.stats.sjeler}.`]);
      return;
    }
    this.openDialog("Reklamebyrå", [`Én løgn, mange unger. Du har ${this.stats.kroner} kr.`], [
      ...CAMPAIGNS.map((c) => {
        const done = this.campaigns.includes(c.name);
        return {
          label: done ? `${c.name} (kjørt)` : `${c.name}: ${c.price} kr, +${c.souls} sjeler`,
          disabled: done || this.stats.kroner < c.price,
          act: () => {
            this.stats = { ...this.stats, kroner: this.stats.kroner - c.price };
            for (let i = 0; i < c.souls; i++) this.stats = addSoul(this.stats);
            this.stats = { ...this.stats, grat: this.stats.grat + c.souls };
            this.campaigns.push(c.name);
            sfx("soul", 0.8);
            this.openDialog("Kampanjen er ute", [c.text, "", `+${c.souls} sjeler, +${c.souls * DAYS_PER_SOUL} dager livstid.`]);
            this.store();
          },
        };
      }),
      { label: "Lukk", act: () => {} },
    ]);
  }

  private openPc(): void {
    this.pc = new Pc({
      kroner: () => this.stats.kroner,
      mistanke: () => this.stats.mistanke,
      stage: () => stage(this.stats.sjeler),
      has: (i) => this.items.has(i),
      stock: (w) => this.stock[w.name] ?? 0,
      buy: (w) => {
        this.stats = addSuspicion({ ...this.stats, kroner: this.stats.kroner - w.price }, -(w.calm ?? 0));
        if (w.item) this.items.add(w.item);
        if (w.card) this.stock[w.name] = (this.stock[w.name] ?? 0) + 1;
        this.bought++;
        sfx("coin");
        this.store();
      },
      mails: () => MAILS.filter((m) => this.mails.includes(m.id)).reverse(),
      isRead: (id) => this.read.includes(id),
      markRead: (id) => { if (!this.read.includes(id)) this.read.push(id); },
      bonusDone: (kid) => this.bonusDone.includes(kid),
      bank: () => this.bank,
      bankRate: BANK_RATE,
      move: (kr) => {
        // kr > 0 puts cash in the bank, kr < 0 takes it out; never more than there is
        const amount = kr > 0 ? Math.min(kr, this.stats.kroner) : -Math.min(-kr, Math.floor(this.bank));
        if (amount === 0) return;
        this.stats = { ...this.stats, kroner: this.stats.kroner - amount };
        this.bank = Math.max(0, this.bank + amount);
        sfx("coin", 0.5);
        this.store();
      },
      hit: (...k) => this.hit(...k),
      confirm: () => this.confirm(),
      addHit: (x, y, w, h, fn) => this.hits.push({ x, y, w, h, fn }),
      blip: () => sfx("blip", 0.4),
    });
  }

  private phone(): void {
    const m = MISSIONS[this.missionIdx];
    if (m?.finale) {
      if (this.stats.sjeler >= m.finale) {
        this.openDialog("Djevelen", ["«Tretti sjeler. Bli der du er. Jeg kommer ned.»"], [
          { label: "Jeg venter.", act: () => this.startEnding() },
        ], "devil");
      } else {
        this.openDialog("Djevelen", [`«${m.text}»`, `Du har ${this.stats.sjeler} av ${m.finale} sjeler.`], [], "devil");
      }
      return;
    }
    if (this.hired) {
      this.openDialog("Djevelen", ["«Du jobber for meg nå, Erling. Fortsett sånn. Kaffemaskinen er fortsatt lunken.»"], [], "devil");
      return;
    }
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
    const st = stage(this.stats.sjeler);
    const open = this.helpers.filter((h) => st >= h.def.stage);
    if (open.length === 0) {
      this.openDialog("Rekruttering", [`Låst. Åpner på trinn 2 (Nabolaget): ${STAGES[1].sjeler} sjeler. Du har ${this.stats.sjeler}.`]);
      return;
    }
    const lines = this.helpers.map((h) => {
      const d = h.def;
      if (st < d.stage) return `${d.name}: åpner på trinn ${d.stage}.`;
      if (h.hired) return `${d.name} jobber (${BUS.find((b) => b.area === d.area)?.name ?? "gata"}). Samvittigheten holder i ${Math.ceil(h.morale)} sekunder til.`;
      return `${d.name}, ${d.age}. ${d.text}`;
    });
    this.openDialog("Rekruttering", [...lines, "", "Hver unge de får til å grine gir deg en sjel. Men blir de sett, stiger mistanken."], [
      ...open.map((h) => {
        const d = h.def, raise = Math.round(d.price * 0.6);
        return h.hired
          ? {
            label: `Gi ${d.name} lønnsøkning: ${raise} kr`,
            disabled: this.stats.kroner < raise,
            act: () => {
              this.stats = { ...this.stats, kroner: this.stats.kroner - raise };
              Object.assign(h, { morale: MORALE, warned: false });
              this.toast(`${d.name}: «Takk, sjef. Jeg glemte helt at jeg hadde samvittighet.»`);
            },
          }
          : {
            label: `Ansett ${d.name}: ${d.price} kr`,
            disabled: this.stats.kroner < d.price,
            act: () => {
              this.stats = { ...this.stats, kroner: this.stats.kroner - d.price };
              Object.assign(h, { ...newHelper(d), hired: true, morale: MORALE });
              const where = d.area === "street" ? "ute i gata" : `på ${BUS.find((b) => b.area === d.area)?.name.toLowerCase()}`;
              this.toast(`${d.name} er ansatt og er ${where} nå. Se etter capsen.`);
            },
          };
      }),
      { label: "Lukk", act: () => {} },
    ]);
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
    const options: PrankDef[] = [...PRANKS[k.def.prop]];
    if (k.candy) options.push(STEAL_CANDY);
    const fromWare = new Map<PrankDef, Ware>();
    for (const w of WARES) {
      if (w.card && (this.stock[w.name] ?? 0) > 0) { options.push(w.card); fromWare.set(w.card, w); }
    }
    const school = (k.def.area ?? "street") === "school";
    const log = [`${k.name} (${k.def.age}) ${introLine(k.def.prop)} ${k.def.hint}`, "Finn det som svir. Hvert kort kan brukes én gang."];
    let alert = guardian ? Math.floor(Math.random() * 15) : null;
    // a kid who knows you well calls out: more suspicion, and the adult is already looking
    if (k.wary >= 2) {
      this.stats = addSuspicion(this.stats, 6 * k.wary);
      if (alert !== null) alert += 15 * k.wary;
      log[1] = `${k.name} roper: «Det er ham igjen!» +${6 * k.wary} mistanke.${guardian ? ` ${guardian.name} ser bort hit.` : ""}`;
      sfx("caught", 0.4);
    } else if (k.wary === 1) log[1] = `${k.name} ser mistenksomt på deg. Kort du har brukt på ${k.name} før, svir mindre.`;
    this.prank = {
      kid: k, options, sel: 0, fromWare, log, alert,
      guardian: guardian?.name ?? null,
      school, played: false, knowsWeak: false, knowsTough: false,
      ended: false,
      cried: false,
      propGone: false,
      pops: [],
      result: null,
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
    if (this.hit("escape")) { this.flee(); return; }
    if (this.hit("v")) { this.waitPrank(); return; }
    if (n === 0) return;
    if (this.hit("arrowright", "d")) { pr.sel = (pr.sel + 1) % n; sfx("blip", 0.4); }
    if (this.hit("arrowleft", "a")) { pr.sel = (pr.sel - 1 + n) % n; sfx("blip", 0.4); }
    if (this.confirm()) this.doPrank(pr.sel);
  }

  private flee(): void {
    const pr = this.prank;
    if (pr?.played) {
      // the kid remembers you
      pr.kid.wary = Math.min(3, pr.kid.wary + 1);
      pr.kid.waryT = 0;
    }
    this.prank = null;
    this.scene = "world";
  }

  /** How loud a card is now: soft shoes make every card one step quieter. */
  private noise(o: PrankDef): Noise {
    return (this.items.has("sko") ? Math.max(0, o.noise - 1) : o.noise) as Noise;
  }

  /** Wait for the adult to look away: attention down, the kid cheers up one step. */
  private waitPrank(): void {
    const pr = this.prank!;
    if (pr.alert === null || pr.ended) return;
    const k = pr.kid;
    pr.alert = Math.max(0, pr.alert - WAIT_CALM);
    const before = k.mood;
    k.mood = Math.min(GLAD, k.mood + 1);
    pr.log = [`Du later som du ser på mobilen. ${pr.guardian} ser bort.`, before < k.mood ? `${k.name} kommer seg litt (humør +1).` : `${k.name} er like glad.`];
    if (before < k.mood) pr.pops.push({ text: "+1", color: "#4ade80", at: this.time });
  }

  /** How much a card hurts this kid now, and why. */
  private damage(o: PrankDef): { dmg: number; notes: string[]; weak: boolean; tough: boolean; seen: boolean } {
    const pr = this.prank!, def = pr.kid.def;
    let dmg = o.dmg;
    const notes: string[] = [];
    const weak = o.kind === def.weak, tough = o.kind === def.tough;
    if (weak) { dmg += 1; notes.push("Det traff et ømt punkt."); }
    if (tough) { dmg = Math.max(0, dmg - 1); notes.push(`${pr.kid.name} bryr seg ikke så mye.`); }
    if (o.kind === "erte" && pr.propGone) { dmg += 1; notes.push("Rett i såret: tingen er jo borte."); }
    const seen = pr.kid.seen.includes(o.label);
    if (seen) { dmg = Math.max(0, dmg - 1); notes.push(`Den har ${pr.kid.name} sett før.`); }
    return { dmg, notes, weak, tough, seen };
  }

  private doPrank(i: number): void {
    const pr = this.prank!;
    const o = pr.options[i];
    if (!o) return;
    if (o.needs && !this.items.has(o.needs)) { pr.log = ["Det kortet trenger nål på stang.", "Bestill den på Rema 666, på PC-en i kjelleren."]; return; }
    const k = pr.kid;
    const before = k.mood;
    const hit = this.damage(o);
    pr.played = true;
    if (!k.seen.includes(o.label)) k.seen.push(o.label);
    if (hit.weak) pr.knowsWeak = true;
    if (hit.tough) pr.knowsTough = true;
    k.mood = lowerMood(k.mood, hit.dmg);
    const change = `Humør: ${MOODS[before]} → ${MOODS[k.mood]}${o.kr ? `. Du tar ${o.kr} kr` : ""}.`;
    if (o.kr) this.stats = { ...this.stats, kroner: this.stats.kroner + o.kr };
    if (o === STEAL_CANDY) k.candy = false;
    const ware = pr.fromWare.get(o);
    if (ware) this.stock[ware.name] = Math.max(0, (this.stock[ware.name] ?? 0) - 1);
    if (o.takesProp) pr.propGone = true;
    if (o.sound) sfx(o.sound);
    if (o.kr) sfx("coin", 0.6);
    pr.pops.push({ text: before === k.mood ? "0" : `-${before - k.mood}`, color: hit.weak ? "#facc15" : "#ef4444", at: this.time });
    if (hit.weak) pr.pops.push({ text: "Svak!", color: "#facc15", at: this.time + 0.2 });
    if (hit.tough) pr.pops.push({ text: "Pff", color: "#9ca3af", at: this.time + 0.2 });
    if (o.kr) pr.pops.push({ text: `+${o.kr} kr`, color: "#facc15", at: this.time + 0.35 });
    pr.options = pr.options.filter((x) => x !== o); // each prank once a visit
    pr.sel = Math.min(i, pr.options.length - 1);
    if (k.mood === 0) {
      const kr = 2 + Math.floor(Math.random() * 5);
      this.stats = kidCried(this.stats, kr);
      sfx("cry", 0.8);
      setTimeout(() => sfx("soul", 0.8), 1200);
      k.cryTimer = CRY_SECONDS;
      pr.log = [o.text, `${k.name} griner!`];
      pr.result = {
        title: `${k.name} griner!`, color: UI.gold,
        lines: [`+${kr + (o.kr ?? 0)} kr`, "+1 sjel", `+${DAYS_PER_SOUL} dager å leve`],
      };
      pr.ended = true;
      pr.cried = true;
      this.countMission(k);
      this.payBonus(k);
      this.store();
      return;
    }
    pr.log = [o.text, [...hit.notes, change].join(" ")];
    if (pr.options.length === 0) pr.log.push("Du har ikke flere kort: gå din vei (Esc).");
    if (pr.alert !== null) {
      pr.alert += NOISE_ALERT[this.noise(o)] * (pr.school ? SCHOOL_ALERT : 1) + Math.random() * 8;
      if (pr.alert >= 100) {
        pr.alert = 100;
        k.mood = Math.min(GLAD, k.mood + 1);
        const sus = pr.school ? CAUGHT_SUSPICION_SCHOOL : CAUGHT_SUSPICION;
        this.stats = addSuspicion(this.stats, sus);
        sfx("caught", 0.7);
        pr.log = [o.text, `${pr.guardian}: «Hva driver du med?»`];
        pr.result = {
          title: "Tatt!", color: "#ef4444",
          lines: [`${pr.guardian} så deg.`, `+${sus} mistanke`, `${k.name} blir trøstet (humør +1)`,
            ...(pr.school ? ["Du blir kastet ut av skolen."] : [])],
        };
        pr.ended = true;
      }
    }
  }

  private endPrank(): void {
    const pr = this.prank!;
    this.flee();
    if (pr.school && !pr.cried && pr.result) this.throwOut(pr.guardian ?? "Rektor");
    if (pr.cried) {
      const f = pr.kid.def.future;
      this.openDialog("30 år senere ...", [f[Math.floor(Math.random() * f.length)], "", "Ding. En sjel til helvete. +45 dager livstid."], [], "future");
    }
  }

  /** A bonus job from a mail: that kid has cried. */
  private payBonus(k: Kid): void {
    const mail = MAILS.find((m) => m.bonus?.kid === k.name && this.mails.includes(m.id));
    if (!mail?.bonus || this.bonusDone.includes(k.name)) return;
    this.bonusDone.push(k.name);
    this.stats = { ...this.stats, kroner: this.stats.kroner + mail.bonus.kr, dager: this.stats.dager + mail.bonus.days };
    this.toast(`Bonus fra djevelen: +${mail.bonus.kr} kr og ${mail.bonus.days} dager.`);
  }

  private countMission(k: Kid): void {
    if (!this.missionActive) return;
    const m = MISSIONS[this.missionIdx];
    if (m.area && (k.def.area ?? "street") !== m.area) return;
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
    if (this.pc) this.pc.render(this.g, this.w, this.h);
    if (this.menu !== null) this.renderMenu();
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
    g.fillStyle = this.where === "street" || this.where === "lekeplass" ? "#2f5d2a" : "#111827";
    g.fillRect(0, 0, this.w, this.h);

    const x0 = Math.max(0, Math.floor(cx / ts)), x1 = Math.min(m.w - 1, Math.floor((cx + this.w) / ts));
    const y0 = Math.max(0, Math.floor(cy / ts)), y1 = Math.min(m.h - 1, Math.floor((cy + this.h) / ts));
    const sx = (x: number) => Math.round(x * ts - cx), sy = (y: number) => Math.round(y * ts - cy);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawTile(g, m.ground[y * m.w + x], sx(x), sy(y), ts);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawTile(g, m.obj[y * m.w + x], sx(x), sy(y), ts);

    const people: { y: number; draw: () => void }[] = [];
    if (this.watched()) {
      const emma = this.kidsHere().find((k) => k.def.prop === "kritt");
      if (emma) drawTile(g, CHALK, sx(emma.def.x - 0.5), sy(emma.def.y - 0.2), ts);
      for (const a of this.adultsHere()) this.drawCone(a, sx, sy, ts);
      for (const k of this.kidsHere()) people.push({ y: k.y, draw: () => this.drawKid(k, sx, sy, ts) });
      for (const a of this.adultsHere()) people.push({ y: a.y, draw: () => this.drawPersonAt(a, sx, sy, ts) });
      for (const h of this.helpers) {
        if (h.hired && h.def.area === this.where) people.push({ y: h.p.y, draw: () => this.drawHelper(h, sx, sy, ts) });
      }
    }
    people.push({ y: p.y, draw: () => this.drawPersonAt(p, sx, sy, ts) });
    people.sort((a, b) => a.y - b.y).forEach((o) => o.draw());

    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawTile(g, m.over[y * m.w + x], sx(x), sy(y), ts);
    if (this.where === "street") {
      // the sign on the police station
      const w = ts * 2.4, h = ts * 0.55, x = sx(31) - w / 2, y = sy(29.55);
      g.fillStyle = "#1e3a8a"; g.fillRect(x, y, w, h);
      g.strokeStyle = "#f9fafb"; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      text(g, "POLITI", sx(31), y + h * 0.75, Math.round(h * 0.6), "#f9fafb", "center", true);
    }

    if (this.where === "police") {
      // the officer behind the counter
      drawPerson(g, SPRITES.bald, "down", 0, sx(9.5), sy(2.9), ts);
      g.fillStyle = "#1e3a8a"; g.fillRect(sx(9.5) - 5 * (ts / TILE), sy(2.9) - ts + ts / TILE, 10 * (ts / TILE), 3 * (ts / TILE));
      text(g, "Betjenten", sx(9.5), sy(2.9) - ts - 6, 12, "#93c5fd", "center", true);
      text(g, "POLITI", sx(9.9), sy(0.75), 14, "#93c5fd", "center", true);
    } else if (this.where !== "office") {
      const light = this.where === "badet"; // names in dark letters on the light tiles of the swimming hall
      for (const k of this.kidsHere()) {
        drawMood(g, k.mood, sx(k.x), sy(k.y) - ts * 1.05, Math.max(2, S - 0.5));
        text(g, k.name, sx(k.x), sy(k.y) + 14, 12, light ? "#1f2937" : "#fff", "center", true);
        if (k.wary > 0) text(g, k.wary >= 2 ? "kjenner deg!" : "på vakt", sx(k.x), sy(k.y) + 28, 12, k.wary >= 2 ? "#f87171" : "#fdba74", "center", true);
      }
      for (const a of this.adultsHere()) {
        if (a.sees) text(g, "!", sx(a.x), sy(a.y) - ts * 1.05, 26, "#ef4444", "center", true);
        text(g, a.name, sx(a.x), sy(a.y) + 14, 11, light ? "#374151" : "#e5e7eb", "center");
      }
    } else {
      if (this.phoneRinging() && Math.floor(this.time * 3) % 2 === 0) text(g, "!", sx(2.8), sy(5.9), 28, "#facc15", "center", true);
      const at: Record<string, [number, number, CanvasTextAlign]> = {
        pc: [0.5, 1.5, "center"], phone: [0.5, 1.5, "center"], hire: [0.5, 1.5, "center"],
        ads: [-0.15, 0.6, "right"], exit: [0.5, -0.25, "center"],
      };
      for (const s of this.maps.office.spots) {
        const locked = (s.id === "hire" && stage(this.stats.sjeler) < 2) || (s.id === "ads" && stage(this.stats.sjeler) < 3);
        const [ox, oy, align] = at[s.id] ?? [0.5, 1.4, "center"];
        text(g, `${locked ? "[låst] " : ""}${s.label}`, sx(s.x + ox), sy(s.y + oy), 12, locked ? "#9ca3af" : "#fde68a", align, true);
      }
    }

    const near = this.nearest();
    if (near && !this.dialog && !this.pc) {
      const label = near.kind === "kid" ? (near.kid.mood === 0 ? `${near.kid.name} griner` : `Gjør ugagn mot ${near.kid.name}`) : near.spot.label;
      const s = `[E] ${label}`;
      g.font = `700 16px ${FONT}`;
      const w = g.measureText(s).width + 32;
      box(g, this.w / 2 - w / 2, this.h - 70, w, 40);
      text(g, s, this.w / 2, this.h - 44, 16, "#facc15", "center", true);
    }
    text(g, HELP, 12, this.h - 10, 12, "rgba(255,255,255,.7)");
    this.renderTutorial(12, 56);
  }

  /** The tutorial's hint in a box, at x, y. */
  private renderTutorial(x: number, y: number): void {
    const hint = this.tutorialHint();
    if (!hint) return;
    const g = this.g, w = Math.min(360, this.w * 0.34);
    const lines = wrap(g, hint, w - 28, 14);
    box(g, x, y, w, 40 + lines.length * 19, "#4ade80");
    text(g, `Opplæring ${this.tut + 1}/${TUTORIAL.length}`, x + 14, y + 22, 13, "#4ade80", "left", true);
    lines.forEach((l, i) => text(g, l, x + 14, y + 44 + i * 19, 14, UI.text));
  }

  private renderMenu(): void {
    const g = this.g, rows = this.menuRows(), sel = this.menu!;
    g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, 0, this.w, this.h);
    const keys = [
      "Piltaster/WASD: gå", "E, mellomrom eller Enter: gjør noe", "Esc: meny, lukk, gå din vei",
      "M: musikk av/på", "I kortspillet: piltaster velger, Enter spiller, V venter",
    ];
    const W = Math.min(520, this.w - 40), H = 90 + rows.length * 44 + 30 + keys.length * 20;
    const x = (this.w - W) / 2, y = Math.max(56, (this.h - H) / 2);
    box(g, x, y, W, H);
    text(g, "Meny", x + 24, y + 38, 22, UI.gold, "left", true);
    rows.forEach((r, i) => {
      const ry = y + 60 + i * 44, on = i === sel;
      box(g, x + 20, ry, W - 40, 36, on ? UI.gold : "#5b4a3a", on ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.03)");
      text(g, `${on ? "> " : ""}${r.label}`, x + 34, ry + 24, 16, on ? UI.gold : UI.text, "left", on);
      this.hits.push({ x: x + 20, y: ry, w: W - 40, h: 36, fn: () => { this.menu = i; if (r.act) r.act(); } });
      if (r.vol) {
        const v = settings[r.vol], bw = 160, bx = x + W - 40 - bw - 50;
        text(g, "<", bx - 14, ry + 24, 16, UI.muted, "center", true);
        g.fillStyle = "#3f3446"; g.fillRect(bx, ry + 12, bw, 12);
        g.fillStyle = UI.gold; g.fillRect(bx, ry + 12, bw * v, 12);
        text(g, ">", bx + bw + 14, ry + 24, 16, UI.muted, "center", true);
        text(g, `${Math.round(v * 100)} %`, x + W - 34, ry + 24, 14, UI.text, "right");
        const vol = r.vol;
        this.hits.push({ x: bx - 26, y: ry, w: 26, h: 36, fn: () => this.setVolume(vol, settings[vol] - 0.1) });
        this.hits.push({ x: bx, y: ry, w: bw + 26, h: 36, fn: () => this.setVolume(vol, settings[vol] + 0.1) });
      }
    });
    let ky = y + 60 + rows.length * 44 + 26;
    text(g, "Taster", x + 24, ky, 15, UI.gold, "left", true);
    for (const k of keys) { ky += 20; text(g, k, x + 24, ky, 13, UI.muted); }
  }

  private drawPersonAt(p: Person, sx: (x: number) => number, sy: (y: number) => number, ts: number): void {
    const frame = walkFrame(p.moving, p.anim);
    drawPerson(this.g, p.sprite, p.dir, frame, sx(p.x), sy(p.y), ts);
  }

  /** A helper: a teenager with a coloured cap, the name, and dots while at a kid. */
  private drawHelper(h: Helper, sx: (x: number) => number, sy: (y: number) => number, ts: number): void {
    const g = this.g, p = h.p, px = ts / TILE;
    const x = sx(p.x), y = sy(p.y);
    drawPerson(g, p.sprite, p.dir, walkFrame(p.moving, p.anim), x, y, ts * 0.95);
    g.fillStyle = h.def.cap;
    g.fillRect(x - 5 * px, y - ts * 0.95 + 1 * px, 10 * px, 3 * px);
    g.fillRect(x + (p.dir === "left" ? -8 : 3) * px, y - ts * 0.95 + 3 * px, 5 * px, 1.5 * px);
    text(g, h.def.name, x, y + 14, 12, "#fca5a5", "center", true);
    if (h.target && !p.moving && h.t > 0) {
      const dots = ".".repeat(1 + (Math.floor(this.time * 3) % 3));
      box(g, x - 22, y - ts * 1.6, 44, 24, UI.muted);
      text(g, dots, x, y - ts * 1.6 + 17, 16, UI.text, "center", true);
    }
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
    g.arc(ox, oy, this.coneLength(a) * ts, base - CONE_HALF_ANGLE, base + CONE_HALF_ANGLE);
    g.closePath();
    g.fillStyle = a.sees ? "rgba(239,68,68,.28)" : "rgba(253,224,71,.22)";
    g.fill();
  }

  private renderHud(): void {
    const g = this.g, s = this.stats;
    g.fillStyle = "#1d1520";
    g.fillRect(0, 0, this.w, 44);
    g.fillStyle = UI.gold;
    g.fillRect(0, 44, this.w, 2);
    let x = 18;
    const item = (draw: () => void, label: string, color = "#f9fafb") => {
      draw();
      text(g, label, x + 16, 28, 16, color, "left", true);
      g.font = `700 16px ${FONT}`;
      x += 16 + g.measureText(label).width + 28;
    };
    item(() => coin(g, x + 4, 22, 9), `${s.kroner} kr`);
    item(() => ghost(g, x + 4, 22, 10), `${s.sjeler} sjeler`);
    item(() => hourglass(g, x + 4, 22, 10), `Livstid: ${formatLifetime(s.dager)}`, s.dager < 60 ? "#f87171" : "#f9fafb");
    eye(g, x + 4, 22, 10);
    text(g, "Mistanke", x + 20, 28, 16, "#f9fafb", "left", true);
    x += 100;
    g.fillStyle = "#3f3446"; g.fillRect(x, 15, 140, 14);
    g.fillStyle = s.mistanke > 70 ? "#ef4444" : "#facc15";
    g.fillRect(x, 15, Math.max(4, 1.4 * s.mistanke), 14);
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
      box(g, this.w / 2 - Math.min(300, this.w / 2 - 20), y, Math.min(600, this.w - 40), h, UI.muted);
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
    const border = d.style === "devil" ? "#ef4444" : d.style === "future" ? "#d6b37a" : UI.gold;
    const fill = d.style === "devil" ? "rgba(69,10,10,.97)" : d.style === "future" ? "rgba(41,32,20,.97)" : UI.ink;
    box(g, x, y, W, H, border, fill);
    text(g, d.title, x + 24, y + 38, 20, border, "left", true);
    lines.forEach((l, i) => text(g, l, x + 24, y + 72 + i * 24, 17, "#f9fafb"));
    d.choices.forEach((c, i) => {
      const by = y + 72 + lines.length * 24 + 6 + i * 42;
      const sel = i === d.sel;
      box(g, x + 20, by, W - 40, 34, sel ? border : "#5b4a3a", sel ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.03)");
      text(g, `${sel ? "> " : ""}${c.label}`, x + 34, by + 23, 16, c.disabled ? "#6b7280" : sel ? border : "#f9fafb", "left", sel);
      this.hits.push({ x: x + 20, y: by, w: W - 40, h: 34, fn: () => this.choose(d, i) });
    });
  }

  private renderPrank(): void {
    const g = this.g, pr = this.prank!, k = pr.kid;
    const W = this.w, H = this.h;
    const cardW = clamp(W / 6.4, 104, 150), cardH = Math.round(cardW * 1.36);
    const stripTop = H - Math.round(cardH * 0.78) - 34;
    const floorY = stripTop;
    const big = Math.min(W, H) / 4.6;

    // the place: sky, a strip of the place, ground
    g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, W, H);
    const t = 64;
    const indoor = {
      klasserom: BOARD, korridor: LOCKER, gymsal: WALL_BARS, kjopesenter: TILES.shopWindow[1], svommehall: TILES.water[4],
    } as Partial<Record<KidDef["place"], number>>;
    const wallTile = indoor[k.def.place];
    if (wallTile !== undefined) {
      g.fillStyle = "#4b4453"; g.fillRect(0, 0, W, floorY);
      const floorTile = { gymsal: GYM_FLOOR, svommehall: POOL_FLOOR, kjopesenter: TILES.sidewalk }[k.def.place as string] ?? 117;
      for (let x = 0; x < W; x += t) {
        for (let y = floorY - big * 1.9 + 2 * t; y < floorY; y += t) drawTile(g, floorTile, x, y, t);
        if (wallTile === BOARD) continue;
        drawTile(g, wallTile, x, floorY - big * 1.9, t);
        drawTile(g, wallTile, x, floorY - big * 1.9 + t, t);
      }
      if (wallTile === BOARD) {
        // one blackboard in the middle of the wall
        const bt = 2 * t, bx0 = Math.round(W * 0.42 / bt) * bt;
        for (let x = bx0; x < bx0 + 3 * bt; x += bt) drawTile(g, BOARD, x, floorY - big * 1.9 - t * 0.2, bt);
      }
    }
    const back = k.def.place === "skolegard" ? 72 : 28;
    const floor = k.def.place === "park" ? 28 : k.def.place === "skolegard" ? 109 : k.def.place === "lekeplass" ? 109 : 36;
    for (let x = 0; wallTile === undefined && x < W; x += t) {
      drawTile(g, back, x, floorY - big * 1.9, t);
      drawTile(g, back, x, floorY - big * 1.9 + t, t);
      for (let y = floorY - big * 1.9 + 2 * t; y < floorY; y += t) drawTile(g, floor, x, y, t);
    }
    if (k.def.place === "park" || k.def.place === "lekeplass") { drawTile(g, 232, 40, floorY - big * 2.4, t * 2); drawTile(g, 259, 40, floorY - big * 2.4 + 2 * t, t * 2); }

    // the kid, big, with the thing they love
    const kx = W * 0.66, ky = stripTop - cardH * 0.3;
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
    drawPerson(g, SPRITES.erling, "up", 0, W * 0.12, stripTop + big * 0.15, big * 1.3);

    // the kid's name plate: name, mood in steps, the goal
    const plateW = 240, plateX = clamp(kx - plateW / 2, 12, W - plateW - 12), plateY = ky - big - 116;
    box(g, plateX, plateY, plateW, 96);
    text(g, `${k.name}, ${k.def.age} år`, plateX + 14, plateY + 26, 18, UI.text, "left", true);
    drawMood(g, k.mood, plateX + plateW - 24, plateY + 34, 2.4);
    for (let i = 0; i < GLAD; i++) {
      g.fillStyle = i < k.mood ? MOOD_COLORS[k.mood] : "#3f3446";
      g.fillRect(plateX + 14 + i * 26, plateY + 38, 22, 10);
    }
    text(g, MOODS[k.mood], plateX + 14 + GLAD * 26 + 4, plateY + 48, 14, UI.text, "left", true);
    text(g, "Mål: humøret ned til 0", plateX + 14, plateY + 66, 13, UI.muted);
    const weakText = pr.knowsWeak ? KIND_NAMES[k.def.weak] : "?";
    const toughText = pr.knowsTough ? KIND_NAMES[k.def.tough] : "?";
    text(g, `Svak for: ${weakText}`, plateX + 14, plateY + 86, 13, pr.knowsWeak ? "#facc15" : UI.muted, "left", pr.knowsWeak);
    text(g, `Tåler: ${toughText}`, plateX + 130, plateY + 86, 13, pr.knowsTough ? "#d6d3d1" : UI.muted, "left", pr.knowsTough);

    // numbers floating up over the kid
    pr.pops = pr.pops.filter((p) => this.time - p.at < 1.4);
    for (const p of pr.pops) {
      const age = this.time - p.at;
      if (age < 0) continue;
      g.globalAlpha = Math.max(0, 1 - age / 1.4);
      text(g, p.text, kx + 30, ky - big - age * 50, 30, p.color, "center", true);
      g.globalAlpha = 1;
    }

    // what happened, top left
    const logW = Math.min(420, W * 0.4);
    const logLines = pr.log.filter(Boolean).flatMap((l, i) => wrap(g, l, logW - 28, 15).map((s) => ({ s, i })));
    box(g, 12, 56, logW, 20 + logLines.length * 21);
    logLines.forEach((l, j) => text(g, l.s, 26, 80 + j * 21, 15, l.i === 0 ? UI.text : UI.gold));
    this.renderTutorial(12, 56 + 20 + logLines.length * 21 + 10);

    // the adult: a countdown, top right
    const gw = Math.min(300, W * 0.34), gx = W - gw - 12;
    box(g, gx, 56, gw, 72, pr.guardian ? "#facc15" : UI.gold);
    eye(g, gx + 26, 86, 11);
    if (pr.guardian && pr.alert !== null) {
      const full = pr.alert >= 70;
      text(g, `${pr.guardian} følger med`, gx + 46, 80, 15, UI.text, "left", true);
      const bw = gw - 66;
      g.fillStyle = "#3f3446"; g.fillRect(gx + 46, 90, bw, 12);
      g.fillStyle = full ? "#ef4444" : pr.alert >= 40 ? "#f97316" : "#facc15";
      g.fillRect(gx + 46, 90, (bw * Math.min(100, pr.alert)) / 100, 12);
      text(g, full ? "Nesten! Vent (V) eller spill stille." : pr.school ? "Skolen: alt bråk merkes ekstra" : "Bråk gjør at de snur seg",
        gx + 46, 116, 12, full ? "#fca5a5" : UI.muted);
    } else {
      text(g, "Ingen voksne ser på", gx + 46, 84, 15, UI.text, "left", true);
      text(g, "Ta den tiden du trenger", gx + 46, 104, 13, UI.muted);
    }

    // the table and your hand of cards
    g.fillStyle = "#1d1520"; g.fillRect(0, stripTop, W, H - stripTop);
    g.fillStyle = UI.gold; g.fillRect(0, stripTop, W, 3);
    const n = pr.options.length, gap = 14;
    const handW = n * cardW + (n - 1) * gap;
    const hx = (W - handW) / 2, hy = stripTop - cardH * 0.22;
    pr.options.forEach((o, i) => {
      const sel = i === pr.sel && !pr.ended;
      const x = hx + i * (cardW + gap), y = hy - (sel ? 18 : 0);
      this.drawCard(o, x, y, cardW, cardH, sel, !!o.needs && !this.items.has(o.needs), this.shownDamage(o));
      if (!pr.ended) this.hits.push({ x, y, w: cardW, h: cardH, fn: () => { pr.sel = i; this.doPrank(i); } });
    });
    if (n === 0 && !pr.ended) text(g, "Ingen kort igjen", W / 2, stripTop + cardH * 0.4, 18, UI.muted, "center", true);

    // leaving, and the keys
    const fw = 150, fx = W - fw - 14, fy = H - 46;
    if (!pr.ended) {
      box(g, fx, fy, fw, 34, UI.muted);
      text(g, "Gå din vei", fx + fw / 2, fy + 23, 15, UI.text, "center", true);
      this.hits.push({ x: fx, y: fy, w: fw, h: 34, fn: () => this.flee() });
      if (pr.alert !== null) {
        const vx = fx - fw - 12;
        box(g, vx, fy, fw, 34, UI.gold);
        text(g, "Vent (V)", vx + fw / 2, fy + 23, 15, UI.text, "center", true);
        this.hits.push({ x: vx, y: fy, w: fw, h: 34, fn: () => this.waitPrank() });
      }
      text(g, `Piltaster: velg kort   Enter: spill${pr.alert !== null ? "   V: vent" : ""}   Esc: gå din vei`, 16, H - 16, 13, UI.muted);
    }

    // the end: a banner with what you got, or what it cost
    if (pr.result) {
      const r = pr.result;
      g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, W, H);
      const bw = Math.min(420, W - 40), bh = 120 + r.lines.length * 30;
      const bx = (W - bw) / 2, by = (H - bh) / 2;
      box(g, bx, by, bw, bh, r.color);
      text(g, r.title, W / 2, by + 52, 34, r.color, "center", true);
      r.lines.forEach((l, i) => text(g, l, W / 2, by + 92 + i * 30, 19, UI.text, "center", i > 0 || r.color === UI.gold));
      text(g, "Enter: fortsett", W / 2, by + bh - 18, 14, UI.muted, "center");
      this.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => this.endPrank() });
    }
  }

  /** The damage a card shows: with what you know about the kid (weak, tough) and the combo. */
  private shownDamage(o: PrankDef): number {
    const pr = this.prank!;
    const d = this.damage(o);
    let dmg = o.dmg + (o.kind === "erte" && pr.propGone ? 1 : 0);
    if (d.weak && pr.knowsWeak) dmg += 1;
    if (d.tough && pr.knowsTough) dmg = Math.max(0, dmg - 1);
    if (d.seen) dmg = Math.max(0, dmg - 1);
    return dmg;
  }

  /** One card: the picture, the name, what it does, its kind and noise. Grey with a lock when you lack the tool. */
  private drawCard(o: PrankDef, x: number, y: number, w: number, h: number, sel: boolean, locked: boolean, dmg = o.dmg): void {
    const g = this.g;
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 4, y + 5, w, h);
    g.fillStyle = locked ? "#bdb6a8" : UI.parchment;
    g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill();
    g.strokeStyle = sel ? "#facc15" : "#7c5a2a"; g.lineWidth = sel ? 4 : 2; g.stroke();
    g.strokeStyle = "rgba(124,90,42,.35)"; g.lineWidth = 1; g.strokeRect(x + 6.5, y + 6.5, w - 13, h - 13);
    // the picture
    const p = Math.floor((w * 0.5) / 12);
    g.globalAlpha = locked ? 0.45 : 1;
    drawIcon(g, o.icon, x + (w - 12 * p) / 2, y + h * 0.2, p);
    g.globalAlpha = 1;
    // what it does: the damage in a red seal, the money in gold
    g.fillStyle = "#b91c1c"; g.beginPath(); g.arc(x + 21, y + 21, 16, 0, Math.PI * 2); g.fill();
    if (dmg !== o.dmg) { g.strokeStyle = dmg > o.dmg ? "#facc15" : "#9ca3af"; g.lineWidth = 3; g.stroke(); }
    text(g, `-${dmg}`, x + 21, y + 28, 18, "#fff", "center", true);
    if (o.kr) {
      g.fillStyle = "#a16207"; g.beginPath(); g.roundRect(x + w - 50, y + 9, 42, 20, 4); g.fill();
      text(g, `+${o.kr} kr`, x + w - 29, y + 24, 12, "#fff", "center", true);
    }
    const lines = wrap(g, o.label, w - 16, 13).slice(0, 3);
    const ty = y + h * 0.2 + 12 * p + 18;
    lines.forEach((l, i) => text(g, l, x + w / 2, ty + i * 16, 13, "#2a1a10", "center", true));
    if (locked) { text(g, "Trenger nål", x + w / 2, y + h - 12, 13, "#7f1d1d", "center", true); return; }
    // the kind (bottom left) and how loud it is (bottom right)
    const kindColor = { ta: "#1d4ed8", erte: "#7e22ce", lure: "#15803d" }[o.kind];
    g.fillStyle = kindColor; g.beginPath(); g.roundRect(x + 8, y + h - 27, 44, 18, 3); g.fill();
    text(g, KIND_NAMES[o.kind], x + 30, y + h - 14, 12, "#fff", "center", true);
    const noise = this.noise(o);
    const noiseColor = ["#57534e", "#b45309", "#b91c1c"][noise];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i < noise ? noiseColor : "#d6cbb0";
      g.fillRect(x + w - 40 + i * 9, y + h - 14 - i * 4, 6, 6 + i * 4);
    }
    text(g, NOISE_NAMES[noise], x + w - 10, y + h - 30, 10, noiseColor, "right", true);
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
    if (this.saved) {
      const st = this.saved.stats;
      text(g, `Lagret spill: ${st.sjeler} sjeler, ${st.kroner} kr, ${formatLifetime(st.dager)} igjen`, W / 2, y + 120, 16, "#fca5a5", "center");
      if (Math.floor(this.time * 2) % 2 === 0) text(g, "Enter: fortsett", W / 2, y + 152, 20, "#fff", "center", true);
      text(g, "N: nytt spill", W / 2, y + 182, 16, "#e5e7eb", "center");
      this.hits.push({ x: 0, y: y + 130, w: W, h: 30, fn: () => { this.pressed.add("enter"); } });
      this.hits.push({ x: 0, y: y + 164, w: W, h: 30, fn: () => { this.pressed.add("n"); } });
    } else {
      if (Math.floor(this.time * 2) % 2 === 0) text(g, "Trykk Enter for å begynne", W / 2, y + 120, 20, "#fff", "center", true);
      this.hits.push({ x: 0, y: 0, w: W, h: H, fn: () => { this.pressed.add("enter"); } });
    }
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
    case "matpakke": return "åpner matpakka. Brunost, akkurat som hun liker.";
    case "lekser": return "viser fram leksene. Alt er riktig.";
    case "kort": return "sorterer samlekortene sine. Hun mangler bare ett.";
    case "kritt": return "tegner en regnbue med kritt.";
    case "is": return "spiser is. Den har tre kuler.";
    case "ballong": return "har en rød ballong. Den er helt ny.";
    case "fotball": return "trikser med fotballen sin.";
    case "sandslott": return "bygger et sandslott med fire tårn.";
    case "bobler": return "blåser såpebobler og ønsker seg noe for hver av dem.";
    case "bamse": return "holder bamsen sin i hånda.";
    case "spill": return "spiller på et lite spill. Han har ikke blunket på ti minutter.";
    case "badering": return "har en oppblåsbar svane rundt magen.";
    case "badeball": return "kaster en badeball opp i lufta.";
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
  } else if (prop === "matpakke") {
    g.fillStyle = "#3b82f6"; g.fillRect(x - 3 * px, y - 2 * px, 6 * px, 4 * px);
    g.fillStyle = "#bfdbfe"; g.fillRect(x - 3 * px, y - 2 * px, 6 * px, px);
  } else if (prop === "lekser") {
    g.fillStyle = "#f9fafb"; g.fillRect(x - 2 * px, y - 5 * px, 5 * px, 7 * px);
    g.fillStyle = "#9ca3af"; for (let k = 0; k < 3; k++) g.fillRect(x - px, y - 4 * px + k * 2 * px, 3 * px, px / 2 + 0.5);
  } else if (prop === "kort") {
    g.fillStyle = "#facc15"; g.fillRect(x - 2 * px, y - 4 * px, 4 * px, 6 * px);
    g.fillStyle = "#ef4444"; g.fillRect(x - px, y - 3 * px, 2 * px, 2 * px);
  } else if (prop === "sandslott") {
    g.fillStyle = "#fbbf24"; g.fillRect(x - 3 * px, y - px, 7 * px, 3 * px); g.fillRect(x - 3 * px, y - 3 * px, 2 * px, 2 * px); g.fillRect(x + 2 * px, y - 3 * px, 2 * px, 2 * px);
    g.fillStyle = "#ef4444"; g.fillRect(x + 2 * px, y - 5 * px, px, 2 * px);
  } else if (prop === "bobler") {
    g.strokeStyle = "#bfdbfe"; g.lineWidth = Math.max(1, px / 2);
    for (const [bx, by, r] of [[1, -8, 2], [4, -11, 1.5], [-1, -12, 1.2]]) { g.beginPath(); g.arc(x + bx * px, y + by * px, r * px, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = "#4ade80"; g.fillRect(x, y - 4 * px, px, 5 * px);
  } else if (prop === "bamse") {
    g.fillStyle = "#92400e"; g.fillRect(x - 2 * px, y - 3 * px, 4 * px, 5 * px); g.fillRect(x - 2 * px, y - 5 * px, px, px); g.fillRect(x + px, y - 5 * px, px, px);
    g.fillStyle = "#d97706"; g.fillRect(x - px, y - px, 2 * px, 2 * px);
  } else if (prop === "spill") {
    g.fillStyle = "#6b7280"; g.fillRect(x - 3 * px, y - 2 * px, 6 * px, 4 * px);
    g.fillStyle = "#4ade80"; g.fillRect(x - 2 * px, y - px, 3 * px, 2 * px);
  } else if (prop === "badering") {
    g.fillStyle = "#f9fafb"; g.fillRect(x - 9 * px, y, 11 * px, 3 * px); g.fillRect(x + px, y - 4 * px, px, 4 * px);
    g.fillStyle = "#f97316"; g.fillRect(x + 2 * px, y - 4 * px, px, px);
  } else if (prop === "badeball") {
    g.fillStyle = "#f9fafb"; g.beginPath(); g.arc(x, y - px, 3.5 * px, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ef4444"; g.fillRect(x - 3 * px, y - 2 * px, 6 * px, px);
    g.fillStyle = "#3b82f6"; g.fillRect(x - px, y - 4 * px, px, 6 * px);
  } else if (prop === "fotball") {
    g.fillStyle = "#f9fafb"; g.beginPath(); g.arc(x, y + 2 * px, 3 * px, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#111"; g.fillRect(x - px / 2, y + 1.5 * px, px, px);
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function newHelper(def: HelperDef): Helper {
  const p: Person = { name: def.name, sprite: def.sprite, x: def.x, y: def.y, dir: "down", moving: false, anim: 0 };
  return { def, hired: false, morale: 0, warned: false, p, target: null, path: [], t: 0, rest: 0, seenToast: -99 };
}
