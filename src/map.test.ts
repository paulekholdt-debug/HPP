import { describe, expect, it } from "vitest";
import { BUS, HELPERS, KIDS } from "./content";
import { buildMall, buildPlayground, buildPool, buildStreet, findPath, isSolid, type TileMap } from "./map";

const MAPS: Record<string, TileMap> = {
  street: buildStreet().map, lekeplass: buildPlayground().map, senter: buildMall().map, badet: buildPool().map,
};

/** A free walk from `from` to the kid, ending next to it. */
function reaches(map: TileMap, from: { x: number; y: number }, k: { name: string; x: number; y: number }): void {
  const path = findPath(map, from, k);
  expect(path.length, k.name).toBeGreaterThan(0);
  for (const p of path) expect(isSolid(map, p.x, p.y), `${k.name} ${p.x},${p.y}`).toBe(false);
  const end = path[path.length - 1];
  expect(Math.abs(end.x - k.x) + Math.abs(end.y - k.y), k.name).toBeLessThan(2.5);
}

describe("the helpers' way round their maps", () => {
  it("finds a free walk from where each helper starts to every kid on that map", () => {
    for (const h of HELPERS) {
      for (const k of KIDS.filter((k) => (k.area ?? "street") === h.area)) reaches(MAPS[h.area], h, k);
    }
  });
});

describe("the bus", () => {
  it("lets you off on a free tile, with a way to every kid there", () => {
    for (const b of BUS) {
      const map = MAPS[b.area];
      expect(isSolid(map, b.at.x, b.at.y), b.name).toBe(false);
      const kids = KIDS.filter((k) => k.area === b.area);
      expect(kids.length, b.name).toBeGreaterThan(0);
      for (const k of kids) {
        expect(isSolid(map, k.x, k.y), k.name).toBe(false);
        reaches(map, b.at, k);
      }
    }
  });
});
