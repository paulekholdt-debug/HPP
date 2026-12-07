import { describe, expect, it } from "vitest";
import { secondsLeft } from "./countdown";

describe("secondsLeft", () => {
  it("starts at 10", () => expect(secondsLeft(0, 0)).toBe(10));
  it("counts whole seconds", () => expect(secondsLeft(0, 2500)).toBe(8));
  it("reaches 0 after 10 seconds", () => expect(secondsLeft(0, 10_000)).toBe(0));
  it("never goes below 0", () => expect(secondsLeft(0, 60_000)).toBe(0));
});
