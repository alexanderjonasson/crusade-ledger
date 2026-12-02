import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "../db";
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
    const deleted = await UnitModel.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Unit not found" });
      return;
    }
    res.status(204).end();
  }),
);
