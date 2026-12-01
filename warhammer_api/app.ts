import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDB } from "./db";
import { UnitModel } from "./models/warhammer";

const app = express();

app.use(cors());
app.use(express.json());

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

export default app;
