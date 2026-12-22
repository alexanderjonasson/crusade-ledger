import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type mongoose from "mongoose";
import { DEMO_EMAILS, UserModel, type UserRole } from "../models/user";
import { ArmyModel } from "../models/army";
import { UnitModel } from "../models/warhammer";
import { loadUnits } from "../data/loadUnits";
import { syncUnits, type SyncResult } from "./syncUnits";

// Two shared accounts anyone can try without registering. They can only be
// entered through POST /api/auth/demo, never with a password.
export const DEMO_ACCOUNTS = {
  user: { email: DEMO_EMAILS.user, displayName: "Demo Commander", role: "user" },
  admin: { email: DEMO_EMAILS.admin, displayName: "Demo Admin", role: "admin" },
} as const satisfies Record<string, { email: string; displayName: string; role: UserRole }>;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;
export const DEMO_ACCOUNT_NAMES = Object.keys(DEMO_ACCOUNTS) as [DemoAccount, ...DemoAccount[]];

async function createSampleArmy(owner: mongoose.Types.ObjectId) {
  // The app counts copies of a unit by its id, so the army must use the real ones,
  // or a Termagants added from the list would count as another unit
  const real = await UnitModel.find({ faction: "Tyranids" }).select("name");
  const idOf = (name: string) => String(real.find((unit) => unit.name === name)?._id ?? `demo-${name}`);
  await ArmyModel.create({
    owner,
    name: "Hive Fleet Example",
    pointLimit: 1000,
    units: [
      { id: idOf("Hive Tyrant"), name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230 },
      { id: idOf("Termagants"), name: "Termagants", faction: "Tyranids", role: "Battleline", points: 60 },
      { id: idOf("Termagants"), name: "Termagants", faction: "Tyranids", role: "Battleline", points: 60 },
      { id: idOf("Carnifexes"), name: "Carnifexes", faction: "Tyranids", role: "Heavy Support", points: 125 },
    ],
  });
}

// Finds a demo account, creating it (with a sample army) on first use
export async function getDemoUser(kind: DemoAccount) {
  const account = DEMO_ACCOUNTS[kind];
  const existing = await UserModel.findOne({ email: account.email });
  if (existing) {
    // The role always follows the list above
    if (existing.role !== account.role) {
      existing.role = account.role;
      await existing.save();
    }
    return existing;
  }

  // Random password nobody knows
  const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
  const user = await UserModel.create({ ...account, passwordHash });
  await createSampleArmy(user._id);
  return user;
}

export type DemoResetResult = { units: SyncResult; demoArmiesRemoved: number };

// Puts the demo back the way it started, since anyone can be the demo admin:
// the units match data/units.json again and the demo accounts get only their
// sample army back. Real users' armies are not touched.
export async function resetDemo(): Promise<DemoResetResult> {
  const units = await syncUnits(loadUnits(), { prune: true });

  const emails = Object.values(DEMO_ACCOUNTS).map((account) => account.email);
  const demoUsers = await UserModel.find({ email: { $in: emails } });
  const removed = await ArmyModel.deleteMany({ owner: { $in: demoUsers.map((user) => user._id) } });
  for (const user of demoUsers) await createSampleArmy(user._id);

  return { units, demoArmiesRemoved: removed.deletedCount };
}
