// Makes an existing account an admin, or a normal user again:
//
//   npm run set-role -- you@example.com admin
//   npm run set-role -- you@example.com user
//
// Register the account in the app first. Run this on your own machine with
// MONGO_URI in .env; there is deliberately no API route for it.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../db";
import { isUserRole, setUserRole } from "../lib/userRoles";

async function main() {
  const [email, role] = process.argv.slice(2);
  if (!email || !role || !isUserRole(role)) {
    console.error("Usage: npm run set-role -- <email> <admin|user>");
    process.exitCode = 1;
    return;
  }

  await connectDB();
  const user = await setUserRole(email, role);
  if (!user) {
    console.error(`No account found for ${email}. Register it in the app first.`);
    process.exitCode = 1;
    return;
  }
  console.log(`${user.displayName} (${user.email}) is now: ${user.role}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
