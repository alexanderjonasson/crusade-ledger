import type { ArmyUnit } from "../types";
import { getTotalPoints, groupArmyUnits, isOverLimit, type PointLimit } from "./army";

// A simplified version of the matched play army rules from Warhammer 40,000
// (10th edition). The builder never blocks the player; it explains what would
// make the army illegal so they can fix it.

// "Rule of Three": the same datasheet at most 3 times, except Battleline and
// Dedicated Transport units, which may be taken up to 6 times. An Epic Hero is
// one named person, so at most 1.
export const MAX_COPIES = 3;
export const MAX_COPIES_TROOPS = 6;
const TROOP_ROLES = new Set(["Battleline", "Transport"]);

export function maxCopies({ role, epicHero }: Pick<ArmyUnit, "role" | "epicHero">): number {
  if (epicHero) return 1;
  return TROOP_ROLES.has(role) ? MAX_COPIES_TROOPS : MAX_COPIES;
}

export function isEpicHero(keywords: string[]): boolean {
  return keywords.some((keyword) => keyword.toLowerCase() === "epic hero");
}

export type RuleId = "warlord" | "rule-of-three" | "single-faction" | "points-limit";

export type RuleCheck = {
  id: RuleId;
  title: string;
  passed: boolean;
  // What is wrong and how to fix it; empty when the rule passes
  problems: string[];
};

export type ArmyReport = {
  checks: RuleCheck[];
  // True when the army has units and every check passes
  battleReady: boolean;
  problemCount: number;
};

function check(id: RuleId, title: string, problems: string[]): RuleCheck {
  return { id, title, passed: problems.length === 0, problems };
}

export function checkArmy(units: ArmyUnit[], limit: PointLimit): ArmyReport {
  const grouped = groupArmyUnits(units);

  const warlord = check(
    "warlord",
    "Has a Warlord",
    units.length > 0 && !units.some((unit) => unit.role === "HQ")
      ? ["Add an HQ unit to lead the army as its Warlord"]
      : [],
  );

  const ruleOfThree = check(
    "rule-of-three",
    "Rule of Three",
    grouped
      .filter((unit) => unit.count > maxCopies(unit))
      .map((unit) => `${unit.name}: ${unit.count} taken, at most ${maxCopies(unit)} allowed`),
  );

  const factions = [...new Set(units.map((unit) => unit.faction))].sort();
  const singleFaction = check(
    "single-faction",
    "One faction",
    factions.length > 1 ? [`Units from ${factions.length} factions: ${factions.join(", ")}`] : [],
  );

  const total = getTotalPoints(units);
  const pointsLimit = check(
    "points-limit",
    limit === null ? "Points limit" : `Within ${limit} pts`,
    isOverLimit(total, limit) && limit !== null ? [`${total - limit} pts over the limit`] : [],
  );

  const checks = [warlord, ruleOfThree, singleFaction, pointsLimit];
  const problemCount = checks.reduce((sum, c) => sum + c.problems.length, 0);
  return { checks, battleReady: units.length > 0 && problemCount === 0, problemCount };
}
