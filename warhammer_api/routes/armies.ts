import crypto from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "../db";
import { ArmyModel, POINT_LIMITS, publicArmy, type ArmyUnit } from "../models/army";
import { UnitModel } from "../models/warhammer";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/errors";

export const MAX_ARMIES_PER_USER = 50;
const MAX_UNITS_PER_ARMY = 300;

const armyBodySchema = z.object({
  name: z.string().trim().min(1, "Give the army a name").max(60),
  pointLimit: z.union([...POINT_LIMITS.map((limit) => z.literal(limit)), z.null()]),
  units: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        name: z.string().min(1).max(100),
        faction: z.string().min(1).max(60),
        role: z.string().min(1).max(30),
        points: z.number().int().min(0).max(10000),
      }),
    )
    .max(MAX_UNITS_PER_ARMY),
});

// Shared armies are public, so what they say comes from our own unit list and not from
// the request. A unit the saved army already had is kept as it was, also when the list
// has changed since.
async function checkUnits(units: ArmyUnit[], saved: ArmyUnit[] = []): Promise<ArmyUnit[]> {
  const listed = await UnitModel.find({ name: { $in: units.map((unit) => unit.name) } });
  return units.map((unit) => {
    const isSame = (other: { name: string; faction: string }) =>
      other.name === unit.name && other.faction === unit.faction;
    const current = listed.find(isSame);
    const before = saved.find((other) => isSame(other) && other.role === unit.role && other.points === unit.points);
    if (before && current?.points !== unit.points) return before;
    if (!current) {
      const message = `${unit.name} is not in the unit list any more. Remove it and save again.`;
      throw new z.ZodError([{ code: "custom", path: ["units"], message, input: unit.name }]);
    }
    const { id, name, faction, role, points, keywords } = current;
    const epicHero = keywords.some((keyword) => keyword.toLowerCase() === "epic hero");
    return { id, name, faction, role, points, ...(epicHero && { epicHero }) };
  });
}

export const armiesRouter = Router();

// Every route here is for the logged-in user's own armies only
armiesRouter.use(requireAuth);

// Finds one of the user's armies. Someone else's army gives the same 404 as
// a missing one, so ids of other users' armies can't be probed.
async function findOwnArmy(id: string, ownerId: string) {
  if (!mongoose.isValidObjectId(id)) return null;
  return ArmyModel.findOne({ _id: id, owner: ownerId });
}

armiesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    await connectDB();
    const armies = await ArmyModel.find({ owner: req.auth!.sub }).sort({ updatedAt: -1 });
    res.json(armies.map(publicArmy));
  }),
);

armiesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = armyBodySchema.parse(req.body);
    await connectDB();

    const count = await ArmyModel.countDocuments({ owner: req.auth!.sub });
    if (count >= MAX_ARMIES_PER_USER) {
      res.status(400).json({ error: `You can save up to ${MAX_ARMIES_PER_USER} armies` });
      return;
    }

    const units = await checkUnits(body.units);
    const army = await ArmyModel.create({ ...body, units, owner: req.auth!.sub });
    res.status(201).json(publicArmy(army));
  }),
);

armiesRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    await connectDB();
    const army = await findOwnArmy(req.params.id, req.auth!.sub);
    if (!army) {
      res.status(404).json({ error: "Army not found" });
      return;
    }
    res.json(publicArmy(army));
  }),
);

armiesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const body = armyBodySchema.parse(req.body);
    await connectDB();

    const army = await findOwnArmy(req.params.id, req.auth!.sub);
    if (!army) {
      res.status(404).json({ error: "Army not found" });
      return;
    }
    army.set({ ...body, units: await checkUnits(body.units, publicArmy(army).units) });
    await army.save();
    res.json(publicArmy(army));
  }),
);

armiesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await connectDB();
    const army = await findOwnArmy(req.params.id, req.auth!.sub);
    if (!army) {
      res.status(404).json({ error: "Army not found" });
      return;
    }
    await army.deleteOne();
    res.status(204).end();
  }),
);

// Turns on the public share link. Calling it again returns the same link.
armiesRouter.post(
  "/:id/share",
  asyncHandler(async (req, res) => {
    await connectDB();
    const army = await findOwnArmy(req.params.id, req.auth!.sub);
    if (!army) {
      res.status(404).json({ error: "Army not found" });
      return;
    }
    if (!army.shareId) {
      // 16 random bytes: far too many combinations to guess other links
      army.shareId = crypto.randomBytes(16).toString("base64url");
      await army.save();
    }
    res.json({ shareId: army.shareId });
  }),
);

// Turns the share link off; the old link stops working
armiesRouter.delete(
  "/:id/share",
  asyncHandler(async (req, res) => {
    await connectDB();
    const army = await findOwnArmy(req.params.id, req.auth!.sub);
    if (!army) {
      res.status(404).json({ error: "Army not found" });
      return;
    }
    army.shareId = undefined;
    await army.save();
    res.status(204).end();
  }),
);
