import { describe, expect, it } from "vitest";
import { KIDS } from "./content";
import { buildStreet, findPath, isSolid } from "./map";

describe("Kevin's way round the street", () => {
  const { map } = buildStreet();

  it("finds a free walk from the cellar door to every kid on the street", () => {
    for (const k of KIDS.filter((k) => (k.area ?? "street") === "street")) {
      const path = findPath(map, { x: 40.5, y: 30.2 }, k);
      expect(path.length, k.name).toBeGreaterThan(0);
      for (const p of path) expect(isSolid(map, p.x, p.y), `${k.name} ${p.x},${p.y}`).toBe(false);
      const end = path[path.length - 1];
      expect(Math.abs(end.x - k.x) + Math.abs(end.y - k.y), k.name).toBeLessThan(2.5);
    }
  });
});
