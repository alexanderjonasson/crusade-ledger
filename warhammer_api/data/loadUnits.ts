import fs from "node:fs";
import path from "node:path";
import { ROLES, type Unit } from "../models/warhammer";

export const UNITS_FILE = path.join(__dirname, "units.json");

// Store links may only point at the official store, so the data file can
// never send users to some other site.
export function isStoreUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "www.warhammer.com";
  } catch {
    return false;
  }
}

// Reads data/units.json and checks every entry, so a typo in the data file
// is caught before anything is written to the database.
export function loadUnits(file = UNITS_FILE): Unit[] {
  const data: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(data)) throw new Error("units.json must contain an array");

  const errors: string[] = [];
  const seen = new Set<string>();

  data.forEach((entry, i) => {
    const where = `units.json entry ${i + 1}`;
    const unit = entry as Partial<Unit>;

    if (typeof unit.name !== "string" || !unit.name.trim()) errors.push(`${where}: missing name`);
    if (typeof unit.faction !== "string" || !unit.faction.trim()) errors.push(`${where}: missing faction`);
    if (!ROLES.includes(unit.role as never)) errors.push(`${where}: unknown role "${unit.role}"`);
    if (typeof unit.points !== "number" || !Number.isInteger(unit.points) || unit.points < 0)
      errors.push(`${where}: points must be a whole number of 0 or more`);
    if (!Array.isArray(unit.keywords) || unit.keywords.some((k) => typeof k !== "string"))
      errors.push(`${where}: keywords must be a list of strings`);

    if (unit.storeUrl !== undefined && !isStoreUrl(unit.storeUrl))
      errors.push(`${where}: storeUrl must be an https link to www.warhammer.com`);

    const key = `${unit.faction}/${unit.name}`;
    if (seen.has(key)) errors.push(`${where}: duplicate unit "${key}"`);
    seen.add(key);
  });

  if (errors.length > 0) throw new Error(`Invalid unit data:\n${errors.join("\n")}`);
  return data as Unit[];
}
