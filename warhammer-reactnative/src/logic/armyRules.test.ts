import { checkArmy, isEpicHero, maxCopies } from "./armyRules";
import type { ArmyUnit } from "../types";

const unit = (name: string, role: string, points = 50, faction = "Orks"): ArmyUnit => ({
  id: `${faction}-${name}`,
  name,
  faction,
  role,
  points,
});

const warboss = unit("Warboss", "HQ", 80);
const boyz = unit("Boyz", "Battleline", 85);
const nobz = unit("Nobz", "Elite", 105);
const times = (u: ArmyUnit, n: number) => Array.from({ length: n }, () => u);

const failing = (units: ArmyUnit[], limit: 500 | 1000 | 2000 | null = null) =>
  checkArmy(units, limit)
    .checks.filter((c) => !c.passed)
    .map((c) => c.id);

describe("checkArmy", () => {
  it("calls a legal army battle ready", () => {
    const report = checkArmy([warboss, ...times(boyz, 2), nobz], 500);

    expect(report.battleReady).toBe(true);
    expect(report.problemCount).toBe(0);
  });

  it("does not call an empty army battle ready, but finds nothing wrong with it either", () => {
    const report = checkArmy([], null);

    expect(report.battleReady).toBe(false);
    expect(report.problemCount).toBe(0);
  });

  it("needs an HQ unit as Warlord", () => {
    expect(failing([boyz])).toEqual(["warlord"]);
  });

  it("allows 3 of a datasheet but not 4", () => {
    expect(failing([warboss, ...times(nobz, 3)])).toEqual([]);

    const report = checkArmy([warboss, ...times(nobz, 4)], null);
    const rule = report.checks.find((c) => c.id === "rule-of-three");
    expect(rule?.problems).toEqual(["Nobz: 4 taken, at most 3 allowed"]);
  });

  it("allows up to 6 Battleline and Transport units", () => {
    const trukk = unit("Trukk", "Transport", 65);
    expect(maxCopies(boyz)).toBe(6);
    expect(maxCopies(trukk)).toBe(6);
    expect(maxCopies(warboss)).toBe(3);

    expect(failing([warboss, ...times(boyz, 6), ...times(trukk, 6)])).toEqual([]);
    expect(failing([warboss, ...times(boyz, 7)])).toEqual(["rule-of-three"]);
  });

  it("allows one of an Epic Hero, also when an older copy lacks the mark", () => {
    const old = unit("Ghazghkull", "HQ", 235);
    const hero = { ...old, epicHero: true };
    expect(isEpicHero(["Character", "Epic Hero"])).toBe(true);
    expect(isEpicHero(["Character"])).toBe(false);

    expect(failing([hero])).toEqual([]);
    for (const army of [[hero, hero], [old, hero]]) {
      const rule = checkArmy(army, null).checks.find((c) => c.id === "rule-of-three");
      expect(rule?.problems).toEqual(["Ghazghkull: 2 taken, at most 1 allowed"]);
    }
  });

  it("flags units from more than one faction", () => {
    const termagants = unit("Termagants", "Battleline", 60, "Tyranids");
    const report = checkArmy([warboss, termagants], null);

    expect(report.checks.find((c) => c.id === "single-faction")?.problems).toEqual([
      "Units from 2 factions: Orks, Tyranids",
    ]);
  });

  it("flags an army over the points limit, and only when there is a limit", () => {
    const army = [warboss, ...times(nobz, 3), ...times(boyz, 2)]; // 565 pts

    expect(failing(army, 500)).toEqual(["points-limit"]);
    expect(failing(army, null)).toEqual([]);
    expect(checkArmy(army, 500).checks.find((c) => c.id === "points-limit")?.problems).toEqual([
      "65 pts over the limit",
    ]);
  });

  it("counts every problem", () => {
    const report = checkArmy([...times(nobz, 4), unit("Gaunts", "Battleline", 60, "Tyranids")], null);
    expect(report.problemCount).toBe(3);
    expect(report.battleReady).toBe(false);
  });
});
