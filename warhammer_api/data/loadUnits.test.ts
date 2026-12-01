import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadUnits } from "./loadUnits";

function writeTemp(data: unknown): string {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "units-")), "units.json");
  fs.writeFileSync(file, JSON.stringify(data));
  return file;
}

const valid = { name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: ["Infantry"] };

describe("data/units.json", () => {
  // Guards the real data file: CI fails if someone adds a broken unit
  it("is valid", () => {
    const units = loadUnits();
    expect(units.length).toBeGreaterThan(0);
  });

  it("gives every faction at least one HQ and one Battleline unit", () => {
    const units = loadUnits();
    const factions = new Set(units.map((unit) => unit.faction));
    for (const faction of factions) {
      const roles = units.filter((unit) => unit.faction === faction).map((unit) => unit.role);
      expect(roles, faction).toContain("HQ");
      expect(roles, faction).toContain("Battleline");
    }
  });
});

describe("loadUnits", () => {
  it("accepts valid units", () => {
    expect(loadUnits(writeTemp([valid]))).toEqual([valid]);
  });

  it("rejects unknown roles, bad points and duplicates, listing every problem", () => {
    const file = writeTemp([
      valid,
      { ...valid, name: "Gretchin", role: "Sidekick" },
      { ...valid, name: "Nobz", points: -5 },
      valid,
    ]);

    expect(() => loadUnits(file)).toThrow(/unknown role "Sidekick"[\s\S]*points must be[\s\S]*duplicate unit "Orks\/Boyz"/);
  });

  it("accepts a store link to the official store and rejects any other site", () => {
    const ok = { ...valid, storeUrl: "https://www.warhammer.com/en-GB/shop/boyz" };
    expect(loadUnits(writeTemp([ok]))).toEqual([ok]);

    for (const storeUrl of ["http://www.warhammer.com/x", "https://evil.example.com/x", "not a url"]) {
      expect(() => loadUnits(writeTemp([{ ...valid, storeUrl }])), storeUrl).toThrow(
        "storeUrl must be an https link to www.warhammer.com",
      );
    }
  });

  it("rejects a file that is not a list", () => {
    expect(() => loadUnits(writeTemp({ units: [] }))).toThrow("must contain an array");
  });
});
