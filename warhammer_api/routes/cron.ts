import crypto from "node:crypto";
import { Router } from "express";
import { connectDB } from "../db";
import { resetDemo } from "../lib/demo";
import { asyncHandler } from "../middleware/errors";

// Vercel Cron calls these routes on the schedule in vercel.json and sends
// "Authorization: Bearer <CRON_SECRET>". Without that secret they refuse.
function isFromCron(header: string | undefined): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

export const cronRouter = Router();

// Every night: units back to data/units.json, demo accounts back to their sample army
cronRouter.get(
  "/reset-demo",
  asyncHandler(async (req, res) => {
    if (!isFromCron(req.get("authorization"))) {
      res.status(401).json({ error: "Not allowed" });
      return;
    }
    await connectDB();
    const result = await resetDemo();
    console.log("Demo reset:", JSON.stringify(result));
    res.json(result);
  }),
);
