import { describe, expect, it } from "vitest";
import { DEVIL, DEVIL_COLORS, ENDING, ENDING_JOB, ENDING_NO, SCRIPT } from "./script";

describe("the animations", () => {
  it("has a voice file for every line", () => {
    const files = Object.keys(import.meta.glob("../public/audio/intro/*.mp3"));
    for (const s of [...SCRIPT, ...ENDING, ...ENDING_JOB, ...ENDING_NO]) {
      if (s.kind === "line") expect(files, s.audio).toContain(`../public/audio/intro/${s.audio}.mp3`);
    }
  });

  it("draws the devil from a full grid with known colours", () => {
    for (const row of DEVIL) {
      expect(row).toHaveLength(16);
      for (const c of row) if (c !== ".") expect(DEVIL_COLORS[c], c).toBeDefined();
    }
  });
});

describe("the sounds", () => {
  it("has a file for every sound effect and both music tracks", async () => {
    const { SFX } = await import("./sfx");
    const files = Object.keys(import.meta.glob("../public/audio/{sfx,musikk}/*.mp3"));
    for (const name of SFX) expect(files).toContain(`../public/audio/sfx/${name}.mp3`);
    for (const t of ["kjeller", "djevel"]) expect(files).toContain(`../public/audio/musikk/${t}.mp3`);
  });
});

describe("the pictures on cards and wares", () => {
  it("are full 12 x 12 grids with known colours, and every ware has one", async () => {
    const { ICONS, ICON_COLORS } = await import("./icons");
    const { WARES } = await import("./content");
    for (const [name, rows] of Object.entries(ICONS)) {
      expect(rows, name).toHaveLength(12);
      for (const row of rows) {
        expect(row, name).toHaveLength(12);
        for (const c of row) if (c !== ".") expect(ICON_COLORS[c], `${name}: ${c}`).toBeDefined();
      }
    }
    for (const w of WARES) expect(ICONS[w.icon], w.name).toBeDefined();
  });
});
