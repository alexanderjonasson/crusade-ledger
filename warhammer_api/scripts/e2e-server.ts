// The API for the end-to-end tests: `npm run e2e-server`
//
// Starts a throwaway MongoDB in memory, fills it with data/units.json and
// runs the API against it, so the tests never touch a real database.
// Everything is gone when the process stops. No .env file is read.
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app";
import { connectDB } from "../db";
import { resetDemo } from "../lib/demo";

const PORT = Number(process.env.PORT) || 5055;

async function main() {
  const mongo = await MongoMemoryServer.create();
  // connectDB reads these when it is called, so setting them here is enough
  process.env.MONGO_URI = mongo.getUri("warhammer-e2e");
  process.env.JWT_SECRET ??= "e2e-secret-that-is-at-least-32-characters-long";

  await connectDB();
  await resetDemo();

  app.listen(PORT, "127.0.0.1", () => {
    console.log(`E2E API running at http://127.0.0.1:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
