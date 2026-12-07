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

  it("reads the helpers, what the kids remember and the tutorial, and an older save without them", () => {
    const more: SaveData = {
      ...good, where: "senter", tut: 3,
      helpers: { Kevin: { hired: true, morale: 90 }, Vanessa: { hired: false, morale: 0 } },
      kids: { Emma: { wary: 2, seen: ["Stjel krittet"] } },
    };
    expect(check(JSON.parse(JSON.stringify(more)))).toEqual(more);
    expect(check({ ...more, kids: { Emma: { wary: "mye", seen: [] } } })).toBeNull();
    expect(check({ ...more, helpers: { Kevin: { hired: "ja", morale: 1 } } })).toBeNull();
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
