import { describe, expect, it } from "vitest";
import { check, type SaveData } from "./save";
import { START } from "./state";

const good: SaveData = {
  stats: { ...START }, items: ["nal"], stock: { "Grønnsåpe": 1 }, missionIdx: 2, missionActive: true, missionCount: 1,
  kevin: { hired: false, morale: 0 }, lastStage: 1, where: "school", x: 3.5, y: 2.8, bank: 12.5,
  mails: ["kontrakt"], read: [], bonusDone: [], campaigns: [], timesCaught: 0, bought: 1, hired: false,
};

describe("the save", () => {
  it("reads back a whole save", () => {
    expect(check(JSON.parse(JSON.stringify(good)))).toEqual(good);
  });

  it("throws away a broken or old save", () => {
    expect(check(null)).toBeNull();
    expect(check({ ...good, where: "mars" })).toBeNull();
    expect(check({ ...good, bank: "mye" })).toBeNull();
    expect(check({ ...good, stats: { kroner: 10 } })).toBeNull();
    const { mails: _, ...old } = good;
    expect(check(old)).toBeNull();
  });
});
