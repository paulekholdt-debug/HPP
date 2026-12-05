import { describe, expect, it } from "vitest";
import { greeting } from "./greeting";

describe("greeting", () => {
  it("greets nobody", () => expect(greeting([])).toBe("Hei!"));
  it("greets one", () => expect(greeting(["Paul"])).toBe("Hei, Paul!"));
  it("greets three", () => expect(greeting(["Henrik", "Peter", "Paul"])).toBe("Hei, Henrik, Peter og Paul!"));
});
