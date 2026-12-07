// The maps: the street (the neighbourhood) and the office (the cellar).
// Tile numbers are places in public/assets/urban.png (Kenney's RPG Urban Pack, CC0): 27 tiles a row, 16 x 16 px.

export const ATLAS_COLS = 27;

/** Tiles drawn by hand instead of from the atlas. */
export const WALL = -2;
export const MATTRESS = -3;
export const PHONE = -4;
export const CHALK = -5;
/** A desk with the office PC. */
export const PC = -9;
/** Inside the school: lockers, a pupil's desk, the blackboard, the gym floor, wall bars. */
export const LOCKER = -10;
export const DESK = -11;
export const BOARD = -12;
export const GYM_FLOOR = -13;
export const WALL_BARS = -14;
/** The police station: the bars of the cell. */
export const BARS = -15;
/** The bus stop on the street and on every place the bus goes. */
export const BUS_STOP = -16;
/** The playground: a slide and a swing. The swimming hall: its tiled floor. */
export const SLIDE = -17;
export const SWING = -18;
export const POOL_FLOOR = -19;
/** The park fence: along the top or bottom, along a side, a corner, a gate post. */
export const FENCE_H = -6;
export const FENCE_V = -7;
export const FENCE_C = -8;

/** House walls, drawn by hand (the atlas has doors and windows, but no plain walls). */
export type WallStyle = "hvit" | "gul" | "rod" | "mur" | "betong";
export type WallPart = "vegg" | "vindu" | "dor";
export const WALL_STYLES: WallStyle[] = ["hvit", "gul", "rod", "mur", "betong"];
const WALL_PARTS: WallPart[] = ["vegg", "vindu", "dor"];
const WALL_BASE = -100;
export function wallTile(style: WallStyle, part: WallPart): number {
  return WALL_BASE - WALL_STYLES.indexOf(style) * 10 - WALL_PARTS.indexOf(part);
}
export function readWall(id: number): { style: WallStyle; part: WallPart } | null {
  if (id > WALL_BASE) return null;
  const n = WALL_BASE - id;
  return { style: WALL_STYLES[Math.floor(n / 10)], part: WALL_PARTS[n % 10] };
}

const T = {
  grass: 28,
  sidewalk: 36,
  asphalt: 440,
  dashH: 433,
  dashV: 462,
  zebra: 435,
  park: [0, 1, 2, 27, 28, 29, 54, 55, 56],
  water: [170, 171, 172, 197, 198, 199, 224, 225, 226],
  yard: [81, 82, 83, 108, 109, 110, 135, 136, 137],
  flatRoof: [89, 90, 91, 116, 117, 118, 143, 144, 145],
  /** Roofs: top edge, ridge, middle, bottom edge; each left, middle, right. */
  redRoof: [[17, 18, 19], [44, 45, 46], [71, 72, 73], [98, 99, 100]],
  orangeRoof: [[125, 126, 127], [152, 153, 154], [179, 180, 181], [206, 207, 208]],
  door: 283,
  glassDoor: 285,
  greyDoor: 312,
  shopWindow: [386, 387, 388],
  fence: [382, 383, 384],
  hedge: 329,
  bench: 250,
  bin: 280,
  lampTop: 164,
  lampFoot: 191,
  treeTop: 232,
  treeFoot: 259,
  smallTreeTop: 233,
  smallTreeFoot: 260,
  shelf: 304,
  boxes: 273,
};

export interface TileMap {
  w: number;
  h: number;
  ground: number[];
  /** Things standing on the ground (drawn under the people). -1 = nothing. */
  obj: number[];
  /** Things drawn over the people (tree tops, lamp tops). -1 = nothing. */
  over: number[];
  solid: boolean[];
}

/** A thing on a map (a door, the phone) where E does something when you stand next to it. */
export interface Spot {
  id: string;
  x: number;
  y: number;
  label: string;
}

function blank(w: number, h: number, ground: number): TileMap {
  const n = w * h;
  return { w, h, ground: Array(n).fill(ground), obj: Array(n).fill(-1), over: Array(n).fill(-1), solid: Array(n).fill(false) };
}

function inside(m: TileMap, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < m.w && y < m.h;
}

function ground(m: TileMap, x: number, y: number, t: number): void {
  if (inside(m, x, y)) m.ground[y * m.w + x] = t;
}

function thing(m: TileMap, x: number, y: number, t: number, solid = true): void {
  if (!inside(m, x, y)) return;
  m.obj[y * m.w + x] = t;
  m.solid[y * m.w + x] = solid;
}

function over(m: TileMap, x: number, y: number, t: number): void {
  if (inside(m, x, y)) m.over[y * m.w + x] = t;
}

function fillGround(m: TileMap, x0: number, y0: number, x1: number, y1: number, t: number): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ground(m, x, y, t);
}

/** Fill a rectangle with a 9-part tile set: corners, edges, middle. */
function ninePatch(m: TileMap, x0: number, y0: number, x1: number, y1: number, t: number[], solid = false): void {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const col = x === x0 ? 0 : x === x1 ? 2 : 1;
      const row = y === y0 ? 0 : y === y1 ? 2 : 1;
      if (solid) thing(m, x, y, t[row * 3 + col]);
      else ground(m, x, y, t[row * 3 + col]);
    }
  }
}

/** A pitched roof seen from above: edges all round, the ridge on the second row. */
function roof(m: TileMap, x0: number, y0: number, x1: number, y1: number, t: number[][]): void {
  for (let y = y0; y <= y1; y++) {
    const row = y === y0 ? t[0] : y === y1 ? t[3] : y === y0 + 1 && y1 - y0 >= 3 ? t[1] : t[2];
    for (let x = x0; x <= x1; x++) thing(m, x, y, row[x === x0 ? 0 : x === x1 ? 2 : 1]);
  }
}

/** A row of wall: windows, with doors where asked. */
function facade(m: TileMap, x0: number, x1: number, y: number, style: WallStyle, doors: number[], windowsEvery = 1): void {
  for (let x = x0; x <= x1; x++) {
    const part: WallPart = doors.includes(x) ? "dor" : (x - x0) % windowsEvery === 0 && x !== x0 && x !== x1 ? "vindu" : "vegg";
    thing(m, x, y, wallTile(style, part));
  }
}

function tree(m: TileMap, x: number, y: number): void {
  over(m, x, y - 1, T.treeTop);
  thing(m, x, y, T.treeFoot);
}

function smallTree(m: TileMap, x: number, y: number): void {
  over(m, x, y - 1, T.smallTreeTop);
  thing(m, x, y, T.smallTreeFoot);
}

function lamp(m: TileMap, x: number, y: number): void {
  over(m, x, y - 1, T.lampTop);
  thing(m, x, y, T.lampFoot);
}

export function buildStreet(): { map: TileMap; spots: Spot[] } {
  const W = 48, H = 34;
  const m = blank(W, H, T.grass);

  // Roads: one across (rows 15-17), one down (cols 22-24), with sidewalks.
  fillGround(m, 0, 13, W - 1, 14, T.sidewalk);
  fillGround(m, 0, 18, W - 1, 19, T.sidewalk);
  fillGround(m, 20, 0, 21, H - 1, T.sidewalk);
  fillGround(m, 25, 0, 26, H - 1, T.sidewalk);
  fillGround(m, 0, 15, W - 1, 17, T.asphalt);
  fillGround(m, 22, 0, 24, H - 1, T.asphalt);
  for (let x = 0; x < W; x++) if (x < 22 || x > 24) ground(m, x, 16, T.dashH);
  for (let y = 0; y < H; y++) if (y < 15 || y > 17) ground(m, 23, y, T.dashV);
  for (let y = 15; y <= 17; y++) for (const x of [10, 11, 36, 37]) ground(m, x, y, T.zebra);

  // North-west: three houses with fences.
  const houseColours: WallStyle[] = ["hvit", "gul", "rod"];
  for (let k = 0; k < 3; k++) {
    const x0 = 2 + k * 6;
    roof(m, x0, 4, x0 + 4, 7, T.redRoof);
    facade(m, x0, x0 + 4, 8, houseColours[k], [x0 + 2]);
  }
  for (let x = 1; x <= 19; x++) {
    if ((x - 4) % 6 === 0) continue; // a gate in front of each door
    thing(m, x, 11, T.fence[x % 3]);
  }
  lamp(m, 6, 13);
  lamp(m, 18, 13);

  // North-east: the school and its yard.
  ninePatch(m, 28, 7, 46, 12, T.yard);
  roof(m, 30, 2, 44, 5, T.redRoof);
  facade(m, 30, 44, 6, "mur", [37], 2);
  tree(m, 28, 5);
  tree(m, 46, 5);
  thing(m, 45, 8, T.bin);

  // South-west: the park, with a fence round it and two ways in: from the crossing and from the road on the east.
  ninePatch(m, 1, 20, 18, 32, T.park);
  const parkGates = new Set(["10,20", "11,20", "18,26", "18,27"]);
  for (let y = 20; y <= 32; y++) {
    for (let x = 1; x <= 18; x++) {
      const side = x === 1 || x === 18, end = y === 20 || y === 32;
      if (!side && !end) continue;
      if (parkGates.has(`${x},${y}`)) ground(m, x, y, T.park[4]);
      else thing(m, x, y, side && end ? FENCE_C : side ? FENCE_V : FENCE_H);
    }
  }
  ninePatch(m, 3, 23, 8, 26, T.water, true);
  tree(m, 12, 22);
  tree(m, 16, 22);
  tree(m, 3, 30);
  tree(m, 9, 31);
  tree(m, 16, 30);
  thing(m, 12, 26, T.bench);
  thing(m, 13, 26, T.bench);
  thing(m, 14, 26, T.bin);
  lamp(m, 10, 27);
  for (let x = 11; x <= 17; x++) thing(m, x, 31, T.hedge);

  // South-east: the kiosk and the block of flats with the cellar (the office).
  roof(m, 28, 20, 33, 23, T.orangeRoof);
  [T.shopWindow[0], T.shopWindow[1], T.shopWindow[2], T.glassDoor, T.shopWindow[0], T.shopWindow[2]].forEach((t, i) => thing(m, 28 + i, 24, t));
  ninePatch(m, 36, 21, 45, 26, T.flatRoof, true);
  facade(m, 36, 45, 27, "betong", []);
  facade(m, 36, 45, 28, "betong", [40]);
  thing(m, 42, 29, T.bin);
  // The police station, south of the kiosk.
  roof(m, 28, 27, 33, 29, T.redRoof);
  facade(m, 28, 33, 30, "betong", [30]);
  tree(m, 46, 31);

  // The bus stop by the school yard.
  thing(m, 26, 11, BUS_STOP);

  // A ring of trees around it all. The top row stands one tile in, so its crowns are on the map.
  for (let x = 0; x < W; x++) {
    if (x >= 20 && x <= 26) continue;
    m.solid[x] = true;
    smallTree(m, x, 1);
    smallTree(m, x, H - 1);
  }
  for (let y = 2; y < H; y++) {
    if (y >= 13 && y <= 19) continue;
    smallTree(m, 0, y);
    smallTree(m, W - 1, y);
  }
  // The roads lead out of the map: block their ends.
  for (let x = 20; x <= 26; x++) { m.solid[x] = true; m.solid[(H - 1) * W + x] = true; }
  for (let y = 13; y <= 19; y++) { m.solid[y * W] = true; m.solid[y * W + W - 1] = true; }

  const spots: Spot[] = [
    { id: "office", x: 40, y: 28, label: "Gå ned i kjelleren" },
    { id: "kiosk", x: 31, y: 24, label: "Kiosken" },
    { id: "school", x: 37, y: 6, label: "Gå inn på skolen" },
    { id: "police", x: 30, y: 30, label: "Politistasjonen" },
    { id: "bus", x: 26, y: 11, label: "Bussholdeplassen" },
  ];
  return { map: m, spots };
}

export function buildOffice(): { map: TileMap; spots: Spot[] } {
  const W = 14, H = 10;
  const m = blank(W, H, WALL);
  ninePatch(m, 1, 1, W - 2, H - 2, T.flatRoof);
  for (let x = 0; x < W; x++) { thing(m, x, 0, WALL); thing(m, x, H - 1, WALL); }
  for (let y = 0; y < H; y++) { thing(m, 0, y, WALL); thing(m, W - 1, y, WALL); }
  thing(m, 2, 2, MATTRESS);
  thing(m, 3, 2, MATTRESS);
  thing(m, 9, 1, T.shelf);
  thing(m, 10, 1, T.shelf);
  thing(m, 11, 1, T.boxes);
  thing(m, 2, 6, PHONE);
  thing(m, 11, 6, PC);
  thing(m, 6, 0, T.door);
  thing(m, 7, H - 1, T.greyDoor);
  thing(m, W - 1, 4, T.door);
  const spots: Spot[] = [
    { id: "pc", x: 11, y: 6, label: "PC-en" },
    { id: "phone", x: 2, y: 6, label: "Djevelens telefon" },
    { id: "hire", x: 6, y: 0, label: "Rekruttering" },
    { id: "ads", x: 13, y: 4, label: "Reklamebyrå" },
    { id: "exit", x: 7, y: 9, label: "Gå ut i gata" },
  ];
  return { map: m, spots };
}

/** Inside the school: a corridor with lockers, the classroom on the left, the gym on the right. */
export function buildSchool(): { map: TileMap; spots: Spot[] } {
  const W = 24, H = 14;
  const m = blank(W, H, WALL);
  ninePatch(m, 1, 1, W - 2, H - 2, T.flatRoof);
  fillGround(m, 13, 6, W - 2, H - 2, GYM_FLOOR);
  for (let x = 0; x < W; x++) { thing(m, x, 0, WALL); thing(m, x, H - 1, WALL); }
  for (let y = 0; y < H; y++) { thing(m, 0, y, WALL); thing(m, W - 1, y, WALL); }
  // the corridor: lockers along the top
  for (let x = 2; x <= 21; x++) if (x !== 11 && x !== 12) thing(m, x, 1, LOCKER);
  // the wall below the corridor, with a door into each room
  for (let x = 1; x < W - 1; x++) if (x !== 9 && x !== 18) thing(m, x, 5, WALL);
  for (let y = 5; y < H - 1; y++) thing(m, 12, y, WALL);
  // the classroom: the blackboard and two rows of desks
  for (let x = 3; x <= 6; x++) thing(m, x, 6, BOARD);
  for (const y of [9, 11]) for (const x of [2, 4, 8, 10]) thing(m, x, y, DESK);
  // the gym: wall bars on the far wall
  for (let x = 14; x <= 17; x++) thing(m, x, 6, WALL_BARS);
  thing(m, 0, 2, T.door);
  const spots: Spot[] = [{ id: "leaveSchool", x: 0, y: 2, label: "Gå ut i skolegården" }];
  return { map: m, spots };
}

/** The police station: a cell on the left (bars, a door that opens after the interview), the counter, the way out. */
export function buildPolice(): { map: TileMap; spots: Spot[] } {
  const W = 14, H = 9;
  const m = blank(W, H, WALL);
  ninePatch(m, 1, 1, W - 2, H - 2, T.flatRoof);
  for (let x = 0; x < W; x++) { thing(m, x, 0, WALL); thing(m, x, H - 1, WALL); }
  for (let y = 0; y < H; y++) { thing(m, 0, y, WALL); thing(m, W - 1, y, WALL); }
  for (let y = 1; y <= 4; y++) thing(m, 5, y, BARS);
  for (let x = 1; x <= 5; x++) thing(m, x, 5, BARS);
  thing(m, 1, 1, MATTRESS);
  for (let x = 8; x <= 11; x++) thing(m, x, 3, DESK);
  thing(m, 7, H - 1, T.greyDoor);
  const spots: Spot[] = [{ id: "leavePolice", x: 7, y: H - 1, label: "Gå ut i gata" }];
  return { map: m, spots };
}

/** A fence all round the map (the playground), with a gap at the bottom from x0 to x1. */
function fenceRound(m: TileMap, x0: number, x1: number): void {
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      const side = x === 0 || x === m.w - 1, end = y === 0 || y === m.h - 1;
      if (!side && !end) continue;
      if (y === m.h - 1 && x >= x0 && x <= x1) continue;
      thing(m, x, y, side && end ? FENCE_C : side ? FENCE_V : FENCE_H);
    }
  }
}

/** Walls round an indoor map. */
function walls(m: TileMap): void {
  for (let x = 0; x < m.w; x++) { thing(m, x, 0, WALL); thing(m, x, m.h - 1, WALL); }
  for (let y = 0; y < m.h; y++) { thing(m, 0, y, WALL); thing(m, m.w - 1, y, WALL); }
}

/** The playground (by bus): a sandbox, a slide, swings, benches, a fence with the bus stop in the gap. */
export function buildPlayground(): { map: TileMap; spots: Spot[] } {
  const W = 22, H = 14;
  const m = blank(W, H, T.grass);
  fenceRound(m, 9, 12);
  ninePatch(m, 3, 3, 8, 7, T.yard);
  thing(m, 14, 2, SLIDE);
  thing(m, 15, 2, SLIDE);
  for (const x of [17, 18, 19]) thing(m, x, 2, SWING);
  thing(m, 7, 9, T.bench);
  thing(m, 9, 9, T.bench);
  thing(m, 10, 9, T.bin);
  tree(m, 2, 11);
  tree(m, 19, 11);
  tree(m, 12, 7);
  thing(m, 10, 12, BUS_STOP);
  return { map: m, spots: [{ id: "busBack", x: 10, y: 12, label: "Ta bussen tilbake" }] };
}

/** The shopping centre (by bus): shop windows along the top, a fountain, benches, glass doors out to the bus. */
export function buildMall(): { map: TileMap; spots: Spot[] } {
  const W = 24, H = 14;
  const m = blank(W, H, T.sidewalk);
  walls(m);
  const front = [T.shopWindow[0], T.shopWindow[1], T.shopWindow[2], T.glassDoor];
  for (let x = 1; x < W - 1; x++) thing(m, x, 1, front[(x - 1) % 4]);
  ninePatch(m, 10, 6, 13, 8, T.water, true);
  for (const x of [5, 6, 17, 18]) thing(m, x, x < 10 ? 6 : 9, T.bench);
  thing(m, 9, 6, T.bin);
  thing(m, 14, 8, T.bin);
  smallTree(m, 2, 4);
  smallTree(m, 21, 4);
  thing(m, 11, H - 1, T.glassDoor);
  return { map: m, spots: [{ id: "busBack", x: 11, y: H - 1, label: "Gå ut til bussen" }] };
}

/** The swimming hall (by bus): a pool in the middle, tiles round it, the door out at the bottom. */
export function buildPool(): { map: TileMap; spots: Spot[] } {
  const W = 22, H = 12;
  const m = blank(W, H, POOL_FLOOR);
  walls(m);
  ninePatch(m, 5, 4, 16, 8, T.water, true);
  for (const x of [7, 8, 13, 14]) thing(m, x, 1, T.bench);
  thing(m, 10, H - 1, T.glassDoor);
  return { map: m, spots: [{ id: "busBack", x: 10, y: H - 1, label: "Gå ut til bussen" }] };
}

/** The cell door in the police station: the bar tile that opens. */
export const CELL_DOOR = { x: 5, y: 3 };

/**
 * The shortest walk on the tile grid (four directions) from one point to the nearest free tile next to the goal, as tile
 * centres. Empty when there is no way. For people the game moves on their own (Kevin).
 */
export function findPath(m: TileMap, from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number }[] {
  const free = (x: number, y: number) => inside(m, x, y) && !m.solid[y * m.w + x] && m.ground[y * m.w + x] !== WALL;
  const sx = Math.floor(from.x), sy = Math.floor(from.y), gx = Math.floor(to.x), gy = Math.floor(to.y);
  const prev = new Int32Array(m.w * m.h).fill(-1);
  const start = sy * m.w + sx;
  prev[start] = start;
  const queue = [start];
  let end = -1;
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi], cx = c % m.w, cy = (c - cx) / m.w;
    if (Math.abs(cx - gx) + Math.abs(cy - gy) <= 1) { end = c; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, n = ny * m.w + nx;
      if (free(nx, ny) && prev[n] === -1) { prev[n] = c; queue.push(n); }
    }
  }
  if (end === -1) return [];
  const path: { x: number; y: number }[] = [];
  for (let c = end; c !== start; c = prev[c]) path.unshift({ x: (c % m.w) + 0.5, y: Math.floor(c / m.w) + 0.7 });
  return path;
}

export function isSolid(m: TileMap, x: number, y: number): boolean {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (!inside(m, tx, ty)) return true;
  return m.solid[ty * m.w + tx] || m.ground[ty * m.w + tx] === WALL;
}

export { T as TILES };
