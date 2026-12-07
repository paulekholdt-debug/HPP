import { describe, expect, it } from "vitest";
import { DEVIL, DEVIL_COLORS, SCRIPT } from "./script";

describe("the opening animation", () => {
  it("has a voice file for every line", () => {
    const files = Object.keys(import.meta.glob("../public/audio/intro/*.mp3"));
    for (const s of SCRIPT) {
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
