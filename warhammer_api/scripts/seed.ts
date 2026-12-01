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
import { UnitModel } from "../models/warhammer";
import { loadUnits } from "../data/loadUnits";

async function seed() {
  const prune = process.argv.includes("--prune");
  const units = loadUnits();
  console.log(`Read ${units.length} valid units from data/units.json`);

  await connectDB();
  await UnitModel.syncIndexes();

  const result = await UnitModel.bulkWrite(
    units.map((unit) => ({
      replaceOne: {
        filter: { faction: unit.faction, name: unit.name },
        replacement: unit,
        upsert: true,
      },
    })),
  );
  console.log(
    `Added ${result.upsertedCount}, updated ${result.modifiedCount}, unchanged ${
      units.length - result.upsertedCount - result.modifiedCount
    }`,
  );

  if (prune) {
    const keep = units.map((unit) => ({ faction: unit.faction, name: unit.name }));
    const removed = await UnitModel.deleteMany({ $nor: keep });
    console.log(`Removed ${removed.deletedCount} units that are not in the file`);
  }
}

seed()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
