import { describe, expect, it } from "vitest";
import {
  START, addSuspicion, caught, formatLifetime, kidCried, lowerMood, passTime, stage, DAYS_PER_SOUL,
} from "./state";

describe("mood", () => {
  it("goes down", () => expect(lowerMood(4, 2)).toBe(2));
  it("stops at crying", () => expect(lowerMood(1, 3)).toBe(0));
});

describe("a kid cries", () => {
  const s = kidCried(START, 5);
  it("gives kroner, a soul and life", () => {
    expect(s.kroner).toBe(START.kroner + 5);
    expect(s.sjeler).toBe(1);
    expect(s.dager).toBe(START.dager + DAYS_PER_SOUL);
    expect(s.grat).toBe(1);
  });
});

describe("suspicion", () => {
  it("never above 100", () => expect(addSuspicion(START, 500).mistanke).toBe(100));
  it("never below 0", () => expect(addSuspicion(START, -5).mistanke).toBe(0));
  it("caught: half the money, 60 days, suspicion 30", () => {
    const s = caught({ ...START, kroner: 41, dager: 100, mistanke: 100 });
    expect(s).toMatchObject({ kroner: 20, dager: 40, mistanke: 30 });
  });
});

describe("time", () => {
  it("one day a second, never below 0", () => {
    expect(passTime(START, 10).dager).toBe(START.dager - 10);
    expect(passTime(START, 1000).dager).toBe(0);
  });
  it("is shown in years and months", () => {
    expect(formatLifetime(365 + 65)).toBe("1 år 2 mnd");
    expect(formatLifetime(45)).toBe("45 dager");
  });
});

describe("stage", () => {
  it("starts in the street", () => expect(stage(0)).toBe(1));
  it("neighbourhood at 5 souls", () => expect(stage(5)).toBe(2));
  it("the top at 30 souls, the devil's last call", () => expect(stage(30)).toBe(5));
});
