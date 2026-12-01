import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ArmyUnit } from "./types";
import { POINT_LIMITS, type PointLimit } from "./logic/army";

const STORAGE_KEY = "warhammer-army-builder/army";

export type SavedArmy = {
  units: ArmyUnit[];
  pointLimit: PointLimit;
};

const EMPTY_ARMY: SavedArmy = { units: [], pointLimit: null };

function isArmyUnit(value: unknown): value is ArmyUnit {
  if (typeof value !== "object" || value === null) return false;
  const unit = value as Record<string, unknown>;
  return (
    typeof unit.id === "string" &&
    typeof unit.name === "string" &&
    typeof unit.faction === "string" &&
    typeof unit.role === "string" &&
    typeof unit.points === "number"
  );
}

// Reads the saved army. Anything missing or malformed gives an empty army
// rather than crashing the app.
export async function loadArmy(): Promise<SavedArmy> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_ARMY;

    const data = JSON.parse(raw) as Partial<SavedArmy>;
    const units = Array.isArray(data.units) ? data.units.filter(isArmyUnit) : [];
    const pointLimit = POINT_LIMITS.find((limit) => limit === data.pointLimit) ?? null;
    return { units, pointLimit };
  } catch {
    return EMPTY_ARMY;
  }
}

export async function saveArmy(army: SavedArmy): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(army));
  } catch {
    // Saving is best effort; the army still works for this session.
  }
}
