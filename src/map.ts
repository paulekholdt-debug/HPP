// The maps: the street (the neighbourhood) and the office (the cellar).
// Tile numbers are places in public/assets/urban.png (Kenney's RPG Urban Pack, CC0): 27 tiles a row, 16 x 16 px.

export const ATLAS_COLS = 27;

/** Tiles drawn by hand instead of from the atlas. */
export const WALL = -2;
export const MATTRESS = -3;
export const PHONE = -4;
export const CHALK = -5;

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
  redRoof: 72,
  orangeRoof: 180,
  window: 256,
  windowGreen: 258,
  door: 283,
  doubleDoor: 284,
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
  smallTree: 260,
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

function roof(m: TileMap, x0: number, y0: number, x1: number, y1: number, t: number): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) thing(m, x, y, t);
}

function tree(m: TileMap, x: number, y: number): void {
  over(m, x, y - 1, T.treeTop);
  thing(m, x, y, T.treeFoot);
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
  for (let k = 0; k < 3; k++) {
    const x0 = 2 + k * 6;
    roof(m, x0, 4, x0 + 4, 7, T.redRoof);
    for (let i = 0; i < 5; i++) thing(m, x0 + i, 8, i === 2 ? T.door : T.window);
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
  for (let x = 30; x <= 44; x++) thing(m, x, 6, x === 37 ? T.doubleDoor : T.window);
  tree(m, 28, 5);
  tree(m, 46, 5);
  thing(m, 45, 8, T.bin);

  // South-west: the park.
  ninePatch(m, 1, 20, 18, 32, T.park);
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
  for (let x = 11; x <= 17; x++) thing(m, x, 32, T.hedge);

  // South-east: the kiosk and the block of flats with the cellar (the office).
  roof(m, 28, 21, 33, 23, T.orangeRoof);
  [T.shopWindow[0], T.shopWindow[1], T.shopWindow[2], T.glassDoor, T.shopWindow[0], T.shopWindow[2]].forEach((t, i) => thing(m, 28 + i, 24, t));
  ninePatch(m, 36, 21, 45, 26, T.flatRoof, true);
  for (let x = 36; x <= 45; x++) {
    thing(m, x, 27, T.windowGreen);
    thing(m, x, 28, x === 40 ? T.greyDoor : T.windowGreen);
  }
  thing(m, 42, 29, T.bin);
  tree(m, 30, 29);
  tree(m, 46, 31);

  // A ring of trees around it all.
  for (let x = 0; x < W; x++) {
    if (x >= 20 && x <= 26) continue;
    thing(m, x, 0, T.smallTree);
    thing(m, x, H - 1, T.smallTree);
  }
  for (let y = 0; y < H; y++) {
    if (y >= 13 && y <= 19) continue;
    thing(m, 0, y, T.smallTree);
    thing(m, W - 1, y, T.smallTree);
  }
  // The roads lead out of the map: block their ends.
  for (let x = 20; x <= 26; x++) { m.solid[x] = true; m.solid[(H - 1) * W + x] = true; }
  for (let y = 13; y <= 19; y++) { m.solid[y * W] = true; m.solid[y * W + W - 1] = true; }

  const spots: Spot[] = [
    { id: "office", x: 40, y: 28, label: "Gå ned i kjelleren" },
    { id: "kiosk", x: 31, y: 24, label: "Kiosken" },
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
  thing(m, 6, 0, T.door);
  thing(m, 7, H - 1, T.greyDoor);
  thing(m, W - 1, 4, T.door);
  const spots: Spot[] = [
    { id: "shop", x: 10, y: 1, label: "Lager: kjøp utstyr" },
    { id: "phone", x: 2, y: 6, label: "Djevelens telefon" },
    { id: "hire", x: 6, y: 0, label: "Rekruttering" },
    { id: "ads", x: 13, y: 4, label: "Reklamebyrå" },
    { id: "exit", x: 7, y: 9, label: "Gå ut i gata" },
  ];
  return { map: m, spots };
}

export function isSolid(m: TileMap, x: number, y: number): boolean {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (!inside(m, tx, ty)) return true;
  return m.solid[ty * m.w + tx] || m.ground[ty * m.w + tx] === WALL;
}

export { T as TILES };
