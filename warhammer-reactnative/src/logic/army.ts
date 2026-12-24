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
      // An older copy may lack the mark
      if (unit.epicHero) existing.epicHero = true;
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

// De-duplicated values of one field, for filters and headings: roles in
// table order, factions by name.
export function uniqueValues(units: Unit[], field: "faction" | "role"): string[] {
  const values = [...new Set(units.map((unit) => unit[field]))].sort();
  return field === "role" ? values.sort((a, b) => roleRank(a) - roleRank(b)) : values;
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

// The battlefield roles a unit can have, in table order
export const UNIT_ROLES = ["HQ", "Battleline", "Elite", "Fast Attack", "Heavy Support", "Transport"];

// Plain-text army list for sharing, grouped by faction and role, e.g.
//
//   Warhammer 40K Army: 915 / 1000 pts (9 units)
//
//   TYRANIDS
//   HQ
//   - Hive Tyrant: 230 pts
//   Battleline
//   - 3x Termagants: 180 pts
export function formatArmyList(units: ArmyUnit[], limit: PointLimit): string {
  if (units.length === 0) return "Warhammer 40K Army: no units yet";

  const total = getTotalPoints(units);
  const points = limit === null ? `${total} pts` : `${total} / ${limit} pts`;
  const unitLabel = units.length === 1 ? "unit" : "units";
  const lines = [`Warhammer 40K Army: ${points} (${units.length} ${unitLabel})`];

  const grouped = groupArmyUnits(units);
  const factions = [...new Set(grouped.map((unit) => unit.faction))];

  for (const faction of factions) {
    lines.push("", faction.toUpperCase());
    const inFaction = grouped.filter((unit) => unit.faction === faction);
    const roles = [...new Set(inFaction.map((unit) => unit.role))].sort(
      (a, b) => roleRank(a) - roleRank(b),
    );

    for (const role of roles) {
      lines.push(role);
      for (const unit of inFaction.filter((u) => u.role === role)) {
        const count = unit.count > 1 ? `${unit.count}x ` : "";
        lines.push(`- ${count}${unit.name}: ${unit.points * unit.count} pts`);
      }
    }
  }

  return lines.join("\n");
}

// Known roles in table order; anything else goes last
export function roleRank(role: string): number {
  const index = UNIT_ROLES.indexOf(role);
  return index === -1 ? UNIT_ROLES.length : index;
}
