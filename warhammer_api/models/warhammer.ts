import mongoose from "mongoose";

export const ROLES = [
  "HQ",
  "Battleline",
  "Elite",
  "Fast Attack",
  "Heavy Support",
  "Transport",
] as const;
export type Role = (typeof ROLES)[number];

// The shape of one unit in the database
export interface Unit {
  name: string;
  faction: string;
  role: Role;
  points: number;
  keywords: string[];
  // Key of a bundled image in the app, if the unit has one
  image?: string;
  // Direct link to the unit's page in the Warhammer store. When it is
  // missing the app links to a store search for the unit's name instead.
  storeUrl?: string;
}

const unitSchema = new mongoose.Schema<Unit>(
  {
    name: { type: String, required: true, trim: true },
    faction: { type: String, required: true, trim: true, index: true },
    role: { type: String, required: true, enum: ROLES },
    points: { type: Number, required: true, min: 0 },
    keywords: [{ type: String }],
    image: { type: String },
    storeUrl: { type: String },
  },
  { versionKey: false },
);

// A unit name is only unique within its faction
unitSchema.index({ faction: 1, name: 1 }, { unique: true });

export const UnitModel = mongoose.model<Unit>("Unit", unitSchema);
