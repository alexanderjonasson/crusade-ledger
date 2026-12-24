// Integration tests for the demo accounts, the nightly demo reset and the
// admin statistics, against an in-memory MongoDB
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../app";
import { UserModel } from "../models/user";
import { ArmyModel } from "../models/army";
import { UnitModel } from "../models/warhammer";
import { loadUnits } from "../data/loadUnits";
import { DEMO_ACCOUNTS } from "../lib/demo";

let mongo: MongoMemoryServer;
const CRON_SECRET = "cron-secret-for-tests";

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri("warhammer-demo-test");
  process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters-long";
  process.env.CRON_SECRET = CRON_SECRET;
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  if (mongoose.connection.readyState === 1) {
    await UserModel.deleteMany({});
    await ArmyModel.deleteMany({});
    await UnitModel.deleteMany({});
  }
});

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
const lictor = { name: "Lictor", faction: "Tyranids", role: "Elite" as const, points: 60, keywords: ["Infantry"] };

async function demoLogin(account?: "user" | "admin") {
  const res = await request(app).post("/api/auth/demo").send(account ? { account } : {});
  expect(res.status).toBe(200);
  return res.body as { token: string; user: { role: string; displayName: string } };
}

describe("POST /api/auth/demo", () => {
  it("logs into the demo user by default and the demo admin on request", async () => {
    const user = await demoLogin();
    const admin = await demoLogin("admin");

    expect(user.user).toMatchObject({ role: "user", displayName: "Demo Commander" });
    expect(admin.user).toMatchObject({ role: "admin", displayName: "Demo Admin" });

    // Both start with a sample army, like any other account would have armies
    const armies = await request(app).get("/api/armies").set(auth(admin.token));
    expect(armies.body.map((a: { name: string }) => a.name)).toEqual(["Hive Fleet Example"]);
  });

  it("lets the demo admin change units, but the demo user only gets 403", async () => {
    const { token: adminToken } = await demoLogin("admin");
    const { token: userToken } = await demoLogin("user");

    expect((await request(app).post("/api/units").set(auth(adminToken)).send(lictor)).status).toBe(201);
    expect((await request(app).post("/api/units").set(auth(userToken)).send(lictor)).status).toBe(403);
  });

  it("lets the demo admin delete its own units, but not the ones every visitor needs", async () => {
    const { token } = await demoLogin("admin");
    const [first] = loadUnits();
    const kept = await UnitModel.create(first);
    const own = await request(app).post("/api/units").set(auth(token)).send({ ...lictor, name: "Graffiti" });

    const url = `/api/units/${kept._id}`;
    expect((await request(app).delete(url).set(auth(token))).status).toBe(403);
    expect((await request(app).put(url).set(auth(token)).send({ ...first, name: "Graffiti" })).status).toBe(403);
    expect((await request(app).put(url).set(auth(token)).send({ ...first, points: 1 })).status).toBe(200);
    expect((await request(app).delete(`/api/units/${own.body._id}`).set(auth(token))).status).toBe(204);
    expect(await UnitModel.distinct("name")).toEqual([first.name]);
  });

  it("rejects unknown demo accounts", async () => {
    const res = await request(app).post("/api/auth/demo").send({ account: "superuser" });
    expect(res.status).toBe(400);
  });

  it("puts the admin role back if it was taken away from the demo admin", async () => {
    await demoLogin("admin");
    await UserModel.updateOne({ email: DEMO_ACCOUNTS.admin.email }, { role: "user" });

    expect((await demoLogin("admin")).user.role).toBe("admin");
  });
});

describe("GET /api/cron/reset-demo", () => {
  it("refuses requests without the cron secret", async () => {
    const none = await request(app).get("/api/cron/reset-demo");
    const wrong = await request(app).get("/api/cron/reset-demo").set(auth("wrong"));
    expect([none.status, wrong.status]).toEqual([401, 401]);
  });

  it("puts the units and the demo armies back, and leaves real users alone", async () => {
    const { token: adminToken } = await demoLogin("admin");
    const register = await request(app)
      .post("/api/auth/register")
      .send({ email: "real@example.com", password: "long enough password", displayName: "Real" });
    await request(app)
      .post("/api/armies")
      .set(auth(register.body.token))
      .send({ name: "Mine", pointLimit: 500, units: [] });

    // What a visitor might do as the demo admin
    await request(app).post("/api/units").set(auth(adminToken)).send({ ...lictor, name: "Graffiti" });
    await request(app).post("/api/armies").set(auth(adminToken)).send({ name: "Extra", pointLimit: 500, units: [] });

    const res = await request(app).get("/api/cron/reset-demo").set(auth(CRON_SECRET));

    expect(res.status).toBe(200);
    expect(res.body.units.removed).toBe(1);
    expect(await UnitModel.countDocuments()).toBe(loadUnits().length);
    expect(await UnitModel.exists({ name: "Graffiti" })).toBeNull();

    const demoArmies = await request(app).get("/api/armies").set(auth(adminToken));
    expect(demoArmies.body.map((a: { name: string }) => a.name)).toEqual(["Hive Fleet Example"]);
    // The sample army points at real units, so the app counts their copies together
    const ids = demoArmies.body[0].units.map((unit: { id: string }) => unit.id);
    expect(await UnitModel.countDocuments({ _id: { $in: ids } })).toBe(3);
    const realArmies = await request(app).get("/api/armies").set(auth(register.body.token));
    expect(realArmies.body.map((a: { name: string }) => a.name)).toEqual(["Mine"]);
  });
});

describe("GET /api/admin/stats", () => {
  it("is for admins only", async () => {
    const { token } = await demoLogin("user");
    expect((await request(app).get("/api/admin/stats")).status).toBe(401);
    expect((await request(app).get("/api/admin/stats").set(auth(token))).status).toBe(403);
  });

  it("counts users, armies and the most used units and factions", async () => {
    await UnitModel.create([lictor, { ...lictor, name: "Boyz", faction: "Orks", role: "Battleline" as const, points: 85 }]);
    const { token } = await demoLogin("admin");
    const boyz = { id: "b", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 };
    const created = await request(app)
      .post("/api/armies")
      .set(auth(token))
      .send({ name: "Waaagh", pointLimit: 500, units: [boyz, boyz, boyz] });
    await request(app).post(`/api/armies/${created.body.id}/share`).set(auth(token));

    const res = await request(app).get("/api/admin/stats").set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      users: 1,
      newUsersThisWeek: 1,
      armies: 2, // the sample army and Waaagh
      sharedArmies: 1,
      units: 2,
      factions: 2,
      averageArmyPoints: Math.round((475 + 255) / 2),
      largestArmyPoints: 475,
    });
    expect(res.body.topUnits[0]).toEqual({ name: "Boyz", faction: "Orks", count: 3 });
    expect(res.body.topFactions[0]).toEqual({ name: "Tyranids", count: 4 });
    // Nothing about who the users are
    expect(JSON.stringify(res.body)).not.toContain("@");
  });
});
