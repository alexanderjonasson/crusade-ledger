import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDB } from "./db";
import { UnitModel } from "./models/warhammer";
import { authRouter } from "./routes/auth";
import { armiesRouter } from "./routes/armies";
import { sharedRouter } from "./routes/shared";
import { adminUnitsRouter } from "./routes/adminUnits";
import { adminStatsRouter } from "./routes/adminStats";
import { cronRouter } from "./routes/cron";
import { errorHandler } from "./middleware/errors";

const app = express();

// Vercel sits in front of the app, so trust its forwarded client IP
// (used by the login rate limiter)
app.set("trust proxy", 1);

app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.use("/api/auth", authRouter);
app.use("/api/armies", armiesRouter);
app.use("/api/shared", sharedRouter);
// POST/PUT/DELETE on units, admins only; the GET routes below stay public
app.use("/api/units", adminUnitsRouter);
app.use("/api/admin", adminStatsRouter);
app.use("/api/cron", cronRouter);

app.get("/", (req, res) => {
  res.json({ message: "Warhammer 40k API is running" });
});

// GET /api/units             every unit
// GET /api/units?faction=Orks  only that faction's units
app.get("/api/units", async (req, res) => {
  const { faction } = req.query;
  if (faction !== undefined && typeof faction !== "string") {
    res.status(400).json({ error: "faction must be a single value" });
    return;
  }

  try {
    await connectDB();
    const filter = faction ? { faction } : {};
    const units = await UnitModel.find(filter).sort({ faction: 1, name: 1 });
    res.json(units);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Could not fetch units" });
  }
});

app.get("/api/units/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Invalid unit id" });
    return;
  }

  try {
    await connectDB();
    const unit = await UnitModel.findById(req.params.id);
    if (!unit) {
      res.status(404).json({ error: "Unit not found" });
      return;
    }
    res.json(unit);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Could not fetch unit" });
  }
});

// Every faction with how many units it has, sorted by name
app.get("/api/factions", async (req, res) => {
  try {
    await connectDB();
    const factions = await UnitModel.aggregate<{ name: string; unitCount: number }>([
      { $group: { _id: "$faction", unitCount: { $sum: 1 } } },
      { $project: { _id: 0, name: "$_id", unitCount: 1 } },
      { $sort: { name: 1 } },
    ]);
    res.json(factions);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Could not fetch factions" });
  }
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);

export default app;
