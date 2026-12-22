import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "../db";
import { loadUnits } from "../data/loadUnits";
import { isDemoEmail, UserModel } from "../models/user";
import { ROLES, UnitModel } from "../models/warhammer";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/errors";

const unitSchema = z.object({
  name: z.string().trim().min(1, "Give the unit a name").max(100),
  faction: z.string().trim().min(1, "Choose a faction").max(60),
  role: z.enum(ROLES, "Choose a role"),
  points: z.number().int("Points must be a whole number").min(0).max(10000),
  keywords: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  // An empty link means "no link". The literal is tried first, and the host check
  // must not throw, because Zod still runs refinements after the URL check fails.
  storeUrl: z
    .literal("")
    .transform(() => undefined)
    .or(
      z
        .url("Enter a full link, starting with https://")
        .refine(
          (value) => URL.canParse(value) && new URL(value).hostname === "www.warhammer.com",
          "Only links to www.warhammer.com",
        ),
    )
    .optional(),
});

// Only admins may change units; anyone may still read them (see app.ts)
const adminOnly = [requireAuth, requireAdmin];

export const adminUnitsRouter = Router();

function isDuplicate(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;
}

// Anyone can be the demo admin, so the units every visitor needs can't be removed by
// it. The demo admin can still add units, and rename and delete those.
async function isKeptFromDemo(userId: string, unit: { name: string; faction: string }) {
  const user = await UserModel.findById(userId).select("email");
  return (
    isDemoEmail(user?.email ?? "") &&
    loadUnits().some((kept) => kept.name === unit.name && kept.faction === unit.faction)
  );
}

adminUnitsRouter.post(
  "/",
  ...adminOnly,
  asyncHandler(async (req, res) => {
    const body = unitSchema.parse(req.body);
    await connectDB();
    try {
      const unit = await UnitModel.create(body);
      res.status(201).json(unit);
    } catch (err) {
      if (!isDuplicate(err)) throw err;
      res.status(409).json({ error: `${body.faction} already has a unit called ${body.name}` });
    }
  }),
);

adminUnitsRouter.put(
  "/:id",
  ...adminOnly,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(404).json({ error: "Unit not found" });
      return;
    }
    const body = unitSchema.parse(req.body);
    await connectDB();

    const unit = await UnitModel.findById(req.params.id);
    if (!unit) {
      res.status(404).json({ error: "Unit not found" });
      return;
    }
    const renamed = body.name !== unit.name || body.faction !== unit.faction;
    if (renamed && (await isKeptFromDemo(req.auth!.sub, unit))) {
      res.status(403).json({ error: "The demo admin can only rename units added in the demo" });
      return;
    }
    // A removed store link is removed from the database too
    unit.set({ ...body, storeUrl: body.storeUrl ?? undefined });
    try {
      await unit.save();
      res.json(unit);
    } catch (err) {
      if (!isDuplicate(err)) throw err;
      res.status(409).json({ error: `${body.faction} already has a unit called ${body.name}` });
    }
  }),
);

adminUnitsRouter.delete(
  "/:id",
  ...adminOnly,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(404).json({ error: "Unit not found" });
      return;
    }
    await connectDB();
    const unit = await UnitModel.findById(req.params.id);
    if (!unit) {
      res.status(404).json({ error: "Unit not found" });
      return;
    }
    if (await isKeptFromDemo(req.auth!.sub, unit)) {
      res.status(403).json({ error: "The demo admin can only delete units added in the demo" });
      return;
    }
    await unit.deleteOne();
    res.status(204).end();
  }),
);
