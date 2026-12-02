// Uploads data/units.json to MongoDB: `npm run seed`
//
// Units are matched on faction + name, so running it again updates
// existing units instead of creating duplicates. Each unit is replaced with
// exactly what the file says, so a field removed from the file is removed
// from the database too. Units that are in the database but not in the file
// are left alone, unless you pass --prune.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../db";
import { loadUnits } from "../data/loadUnits";
import { syncUnits } from "../lib/syncUnits";

async function seed() {
  const prune = process.argv.includes("--prune");
  const units = loadUnits();
  console.log(`Read ${units.length} valid units from data/units.json`);

  await connectDB();
  const result = await syncUnits(units, { prune });
  console.log(`Added ${result.added}, updated ${result.updated}, unchanged ${result.unchanged}`);
  if (prune) console.log(`Removed ${result.removed} units that are not in the file`);
}

seed()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
