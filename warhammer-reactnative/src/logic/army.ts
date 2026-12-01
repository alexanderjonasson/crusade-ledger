import type { ArmyUnit, Unit } from "../types";

// Game sizes a player can build towards. `null` means no limit.
export const POINT_LIMITS = [500, 1000, 2000] as const;
export type PointLimit = (typeof POINT_LIMITS)[number] | null;

export type GroupedUnit = ArmyUnit & { count: number };

export type UnitFilter = {
  query: string;
  faction: string | null;
  role: string | null;
};

export const EMPTY_FILTER: UnitFilter = { query: "", faction: null, role: null };

export function getTotalPoints(units: ArmyUnit[]): number {
  return units.reduce((sum, unit) => sum + unit.points, 0);
}

// Collapse duplicates into one entry with a count, keeping the order in
// which each unit was first added.
export function groupArmyUnits(units: ArmyUnit[]): GroupedUnit[] {
  const groups = new Map<string, GroupedUnit>();
  for (const unit of units) {
    const existing = groups.get(unit.id);
    if (existing) {
      existing.count += 1;
    } else {
      groups.set(unit.id, { ...unit, count: 1 });
    }
  }
  return [...groups.values()];
}

// Remove one copy of a unit (the most recently added one).
export function removeOne(units: ArmyUnit[], id: string): ArmyUnit[] {
  const index = units.map((unit) => unit.id).lastIndexOf(id);
  if (index === -1) return units;
  return [...units.slice(0, index), ...units.slice(index + 1)];
}

export function isOverLimit(points: number, limit: PointLimit): boolean {
  return limit !== null && points > limit;
}

// Sorted, de-duplicated values of one field, for building filter chips.
export function uniqueValues(units: Unit[], field: "faction" | "role"): string[] {
  return [...new Set(units.map((unit) => unit[field]))].sort();
}

// Matches the search text against name, faction, role and keywords.
export function filterUnits(units: Unit[], filter: UnitFilter): Unit[] {
  const query = filter.query.trim().toLowerCase();

  return units.filter((unit) => {
    if (filter.faction && unit.faction !== filter.faction) return false;
    if (filter.role && unit.role !== filter.role) return false;
    if (!query) return true;

    const haystack = [unit.name, unit.faction, unit.role, ...unit.keywords]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}
