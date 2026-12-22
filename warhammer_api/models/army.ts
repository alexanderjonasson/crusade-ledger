import mongoose from "mongoose";

export const POINT_LIMITS = [500, 1000, 2000] as const;

// A copy of the unit as it was when added, so a saved army does not change
// if the unit data is edited later.
export interface ArmyUnit {
  id: string;
  name: string;
  faction: string;
  role: string;
  points: number;
  // A named character: the app allows one per army
  epicHero?: boolean;
}

export interface Army {
  owner: mongoose.Types.ObjectId;
  name: string;
  units: ArmyUnit[];
  pointLimit: number | null;
  // Random code for the public share link; absent when not shared
  shareId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const armyUnitSchema = new mongoose.Schema<ArmyUnit>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    faction: { type: String, required: true },
    role: { type: String, required: true },
    points: { type: Number, required: true, min: 0 },
    epicHero: Boolean,
  },
  { _id: false },
);

const armySchema = new mongoose.Schema<Army>(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    units: { type: [armyUnitSchema], default: [] },
    pointLimit: { type: Number, enum: [...POINT_LIMITS, null], default: null },
    // sparse: only shared armies have a shareId, and each one is unique
    shareId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, versionKey: false },
);

export const ArmyModel = mongoose.model<Army>("Army", armySchema);

export function publicArmy(army: {
  _id: unknown;
  name: string;
  units: ArmyUnit[];
  pointLimit: number | null;
  shareId?: string | null;
  updatedAt: Date;
}) {
  const totalPoints = army.units.reduce((sum, unit) => sum + unit.points, 0);
  return {
    id: String(army._id),
    name: army.name,
    units: army.units.map(({ id, name, faction, role, points, epicHero }) => ({
      id,
      name,
      faction,
      role,
      points,
      ...(epicHero && { epicHero }),
    })),
    pointLimit: army.pointLimit,
    totalPoints,
    shareId: army.shareId ?? null,
    updatedAt: army.updatedAt,
  };
}

// What anyone with the share link sees: no owner id or email
export function sharedArmyView(
  army: Parameters<typeof publicArmy>[0],
  ownerName: string,
) {
  const { id: _id, shareId: _shareId, ...rest } = publicArmy(army);
  return { ...rest, ownerName };
}
