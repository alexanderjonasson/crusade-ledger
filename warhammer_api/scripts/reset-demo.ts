// Runs the nightly demo reset by hand: `npm run reset-demo`
// Units go back to data/units.json (units not in the file are removed) and
// the demo accounts get only their sample army back.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../db";
import { resetDemo } from "../lib/demo";

async function main() {
  await connectDB();
  const { units, demoArmiesRemoved } = await resetDemo();
  console.log(
    `Units: added ${units.added}, updated ${units.updated}, unchanged ${units.unchanged}, removed ${units.removed}`,
  );
  console.log(`Demo armies reset (${demoArmiesRemoved} removed)`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
