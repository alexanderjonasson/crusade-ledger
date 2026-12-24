// Integration tests for accounts and saved armies, run against a real
// MongoDB server started in memory for this test file.
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../app";
import { connectDB } from "../db";
import { UserModel } from "../models/user";
import { ArmyModel } from "../models/army";
import { UnitModel } from "../models/warhammer";
import { MAX_ARMIES_PER_USER } from "./armies";

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri("warhammer-test");
  process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters-long";
  await connectDB();
}, 120_000); // the first run downloads a MongoDB binary

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  if (mongoose.connection.readyState === 1) {
    await UserModel.deleteMany({});
    await ArmyModel.deleteMany({});
    await UnitModel.deleteMany({});
    await UnitModel.create([
      { _id: BOYZ, name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: [] },
      { _id: WARBOSS, name: "Warboss", faction: "Orks", role: "HQ", points: 80, keywords: [] },
      { _id: GHAZGHKULL, name: "Ghazghkull", faction: "Orks", role: "HQ", points: 235, keywords: ["Epic Hero"] },
    ]);
  }
});

const BOYZ = "64b000000000000000000001";
const WARBOSS = "64b000000000000000000002";
const GHAZGHKULL = "64b000000000000000000003";

const alice = { email: "Alice@Example.com", password: "correct horse battery", displayName: "Alice" };
const bob = { email: "bob@example.com", password: "another long password", displayName: "Bob" };

const sampleArmy = {
  name: "Waaagh!",
  pointLimit: 500,
  units: [
    { id: BOYZ, name: "Boyz", faction: "Orks", role: "Battleline", points: 85 },
    { id: BOYZ, name: "Boyz", faction: "Orks", role: "Battleline", points: 85 },
    { id: WARBOSS, name: "Warboss", faction: "Orks", role: "HQ", points: 80 },
  ],
};

async function register(user = alice) {
  const res = await request(app).post("/api/auth/register").send(user);
  expect(res.status).toBe(201);
  return res.body.token as string;
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe("POST /api/auth/register", () => {
  it("creates an account and returns a token, but never the password hash", async () => {
    const res = await request(app).post("/api/auth/register").send(alice);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      email: "alice@example.com", // stored in lower case
      displayName: "Alice",
      role: "user",
      isDemo: false,
    });
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  it("stores a bcrypt hash, not the password", async () => {
    await register();
    const user = await UserModel.findOne({ email: "alice@example.com" });

    expect(user!.passwordHash).not.toBe(alice.password);
    expect(user!.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it("refuses a second account with the same email, in any letter case", async () => {
    await register();
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...alice, email: "ALICE@example.com" });

    expect(res.status).toBe(409);
  });

  it("answers 409, not 500, when two sign-ups with the same email arrive at once", async () => {
    await connectDB();
    await UserModel.init(); // the unique email index must exist for the race to be caught
    const [first, second] = await Promise.all([
      request(app).post("/api/auth/register").send(alice),
      request(app).post("/api/auth/register").send(alice),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
    expect(await UserModel.countDocuments()).toBe(1);
  });

  it("explains which fields are invalid", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "short", displayName: "A" });

    expect(res.status).toBe(400);
    expect(res.body.details.map((d: { field: string }) => d.field).sort()).toEqual([
      "displayName",
      "email",
      "password",
    ]);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with the right password", async () => {
    await register();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "alice@example.com", password: alice.password });

    expect(res.status).toBe(200);
    expect(res.body.user.displayName).toBe("Alice");
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await register();
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: alice.email, password: "wrong password" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "whatever" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });
});

describe("GET /api/auth/me", () => {
  it("returns the logged-in user", async () => {
    const token = await register();
    const res = await request(app).get("/api/auth/me").set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("alice@example.com");
  });

  it("rejects missing, malformed and tampered tokens", async () => {
    const token = await register();
    const forged = jwt.sign({ sub: "x", role: "admin" }, "some-other-secret-that-is-long-enough");

    for (const header of [{}, { Authorization: "Token abc" }, auth(forged), auth(token + "x")]) {
      const res = await request(app).get("/api/auth/me").set(header);
      expect(res.status).toBe(401);
    }
  });
});

describe("POST /api/auth/demo", () => {
  it("creates the demo account with a sample army once and reuses it", async () => {
    const first = await request(app).post("/api/auth/demo");
    const second = await request(app).post("/api/auth/demo");

    expect(first.status).toBe(200);
    expect(second.body.user.id).toBe(first.body.user.id);

    const armies = await request(app).get("/api/armies").set(auth(second.body.token));
    expect(armies.body).toHaveLength(1);
    expect(armies.body[0].name).toBe("Hive Fleet Example");
  });
});

describe("/api/armies", () => {
  it("requires a login", async () => {
    const res = await request(app).get("/api/armies");
    expect(res.status).toBe(401);
  });

  it("saves, lists, updates and deletes the user's armies", async () => {
    const token = await register();

    const created = await request(app).post("/api/armies").set(auth(token)).send(sampleArmy);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: "Waaagh!", pointLimit: 500, totalPoints: 250 });
    const id = created.body.id;

    const list = await request(app).get("/api/armies").set(auth(token));
    expect(list.body.map((a: { id: string }) => a.id)).toEqual([id]);

    const updated = await request(app)
      .put(`/api/armies/${id}`)
      .set(auth(token))
      .send({ ...sampleArmy, name: "Big Waaagh!", pointLimit: 1000 });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ name: "Big Waaagh!", pointLimit: 1000 });

    const removed = await request(app).delete(`/api/armies/${id}`).set(auth(token));
    expect(removed.status).toBe(204);

    const afterDelete = await request(app).get(`/api/armies/${id}`).set(auth(token));
    expect(afterDelete.status).toBe(404);
  });

  it("keeps the Epic Hero mark on units that have it, and only on those", async () => {
    const token = await register();
    const ghazghkull = { id: GHAZGHKULL, name: "Ghazghkull", faction: "Orks", role: "HQ", points: 235, epicHero: true };
    const units = [ghazghkull, sampleArmy.units[0]];

    await request(app).post("/api/armies").set(auth(token)).send({ ...sampleArmy, units });
    const list = await request(app).get("/api/armies").set(auth(token));

    expect(list.body[0].units).toEqual(units);
  });

  it("never shows, changes or deletes another user's army", async () => {
    const aliceToken = await register(alice);
    const bobToken = await register(bob);
    const { body: army } = await request(app).post("/api/armies").set(auth(aliceToken)).send(sampleArmy);

    const asBob = [
      await request(app).get(`/api/armies/${army.id}`).set(auth(bobToken)),
      await request(app).put(`/api/armies/${army.id}`).set(auth(bobToken)).send(sampleArmy),
      await request(app).delete(`/api/armies/${army.id}`).set(auth(bobToken)),
    ];
    expect(asBob.map((res) => res.status)).toEqual([404, 404, 404]);

    const bobsList = await request(app).get("/api/armies").set(auth(bobToken));
    expect(bobsList.body).toEqual([]);
    expect(await ArmyModel.countDocuments()).toBe(1);
  });

  it("validates the army", async () => {
    const token = await register();
    const res = await request(app)
      .post("/api/armies")
      .set(auth(token))
      .send({ ...sampleArmy, name: "", pointLimit: 750 });

    expect(res.status).toBe(400);
    expect(res.body.details.map((d: { field: string }) => d.field).sort()).toEqual(["name", "pointLimit"]);
  });

  it("takes what a unit is from the unit list, not from the request", async () => {
    const token = await register();
    const save = (unit: object) =>
      request(app).post("/api/armies").set(auth(token)).send({ ...sampleArmy, units: [unit] });

    const cheaper = await save({ ...sampleArmy.units[0], role: "HQ", points: 1, epicHero: true });
    expect(cheaper.status).toBe(201);
    expect(cheaper.body.units).toEqual([sampleArmy.units[0]]);

    const madeUp = await save({ ...sampleArmy.units[0], name: "Visit my site" });
    expect(madeUp.status).toBe(400);
    expect(madeUp.body.details).toEqual([
      { field: "units", message: "Visit my site is not in the unit list any more. Remove it and save again." },
    ]);
  });

  it("keeps the units a saved army already had when the unit list changes", async () => {
    const token = await register();
    const { body: army } = await request(app).post("/api/armies").set(auth(token)).send(sampleArmy);
    await UnitModel.updateOne({ _id: BOYZ }, { points: 100 });
    await UnitModel.deleteOne({ _id: WARBOSS });

    const update = (units: object[]) =>
      request(app).put(`/api/armies/${army.id}`).set(auth(token)).send({ ...sampleArmy, name: "Renamed", units });
    const same = await update(sampleArmy.units);
    expect(same.status).toBe(200);
    expect(same.body).toMatchObject({ name: "Renamed", units: sampleArmy.units });

    // A copy added after the change has today's points
    const more = await update([...sampleArmy.units, { ...sampleArmy.units[0], points: 100 }]);
    expect(more.body.units.map((unit: { points: number }) => unit.points)).toEqual([85, 85, 80, 100]);
  });

  it("returns 404 for an id that is not a valid MongoDB id", async () => {
    const token = await register();
    const res = await request(app).get("/api/armies/not-an-id").set(auth(token));
    expect(res.status).toBe(404);
  });

  it("limits how many armies one user can save", async () => {
    const token = await register();
    const { body } = await request(app).get("/api/auth/me").set(auth(token));
    await ArmyModel.insertMany(
      Array.from({ length: MAX_ARMIES_PER_USER }, (_, i) => ({ ...sampleArmy, name: `Army ${i}`, owner: body.user.id })),
    );

    const res = await request(app).post("/api/armies").set(auth(token)).send(sampleArmy);
    expect(res.status).toBe(400);
  });
});

describe("sharing armies", () => {
  async function aliceWithArmy() {
    const token = await register(alice);
    const { body: army } = await request(app).post("/api/armies").set(auth(token)).send(sampleArmy);
    return { token, army };
  }

  it("creates a share link that anyone can open without logging in", async () => {
    const { token, army } = await aliceWithArmy();

    const shared = await request(app).post(`/api/armies/${army.id}/share`).set(auth(token));
    expect(shared.status).toBe(200);
    expect(shared.body.shareId).toMatch(/^[A-Za-z0-9_-]{20,}$/);

    const publicView = await request(app).get(`/api/shared/${shared.body.shareId}`);
    expect(publicView.status).toBe(200);
    expect(publicView.body).toMatchObject({
      name: "Waaagh!",
      ownerName: "Alice",
      pointLimit: 500,
      totalPoints: 250,
    });
    expect(publicView.body.units).toHaveLength(3);
  });

  it("does not reveal the owner's account or the army's id", async () => {
    const { token, army } = await aliceWithArmy();
    const { body } = await request(app).post(`/api/armies/${army.id}/share`).set(auth(token));

    const publicView = await request(app).get(`/api/shared/${body.shareId}`);
    const json = JSON.stringify(publicView.body);

    expect(json).not.toContain("alice@example.com");
    expect(json).not.toContain(army.id);
    expect(publicView.body).not.toHaveProperty("owner");
  });

  it("returns the same link when sharing again, and shows it in the user's list", async () => {
    const { token, army } = await aliceWithArmy();
    const first = await request(app).post(`/api/armies/${army.id}/share`).set(auth(token));
    const second = await request(app).post(`/api/armies/${army.id}/share`).set(auth(token));

    expect(second.body.shareId).toBe(first.body.shareId);
    const list = await request(app).get("/api/armies").set(auth(token));
    expect(list.body[0].shareId).toBe(first.body.shareId);
  });

  it("stops the old link working when sharing is turned off", async () => {
    const { token, army } = await aliceWithArmy();
    const { body } = await request(app).post(`/api/armies/${army.id}/share`).set(auth(token));

    const stopped = await request(app).delete(`/api/armies/${army.id}/share`).set(auth(token));
    expect(stopped.status).toBe(204);

    const publicView = await request(app).get(`/api/shared/${body.shareId}`);
    expect(publicView.status).toBe(404);
  });

  it("only lets the owner share or unshare an army", async () => {
    const { army } = await aliceWithArmy();
    const bobToken = await register(bob);

    const share = await request(app).post(`/api/armies/${army.id}/share`).set(auth(bobToken));
    const unshare = await request(app).delete(`/api/armies/${army.id}/share`).set(auth(bobToken));
    const anonymous = await request(app).post(`/api/armies/${army.id}/share`);

    expect([share.status, unshare.status, anonymous.status]).toEqual([404, 404, 401]);
  });

  it("answers 404 for unknown and malformed share ids", async () => {
    for (const id of ["doesNotExist12345678", "short", "has spaces in it!!"]) {
      const res = await request(app).get(`/api/shared/${encodeURIComponent(id)}`);
      expect(res.status).toBe(404);
    }
  });
});

describe("PUT /api/auth/password", () => {
  it("changes the password after checking the current one", async () => {
    const token = await register();

    const wrong = await request(app)
      .put("/api/auth/password")
      .set(auth(token))
      .send({ currentPassword: "not my password", newPassword: "a brand new password" });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error).toBe("Wrong password");

    const res = await request(app)
      .put("/api/auth/password")
      .set(auth(token))
      .send({ currentPassword: alice.password, newPassword: "a brand new password" });
    expect(res.status).toBe(200);

    const oldLogin = await request(app).post("/api/auth/login").send({ email: alice.email, password: alice.password });
    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: alice.email, password: "a brand new password" });
    expect(oldLogin.status).toBe(401);
    expect(newLogin.status).toBe(200);
  });

  it("ends every older login and hands back a new token", async () => {
    const token = await register();
    const otherDevice = (await request(app).post("/api/auth/login").send(alice)).body.token as string;

    const res = await request(app)
      .put("/api/auth/password")
      .set(auth(token))
      .send({ currentPassword: alice.password, newPassword: "a brand new password" });

    expect(res.status).toBe(200);
    expect((await request(app).get("/api/auth/me").set(auth(res.body.token))).status).toBe(200);
    expect((await request(app).get("/api/armies").set(auth(token))).status).toBe(401);
    expect((await request(app).get("/api/armies").set(auth(otherDevice))).status).toBe(401);
  });

  it("needs a login and a long enough new password", async () => {
    const token = await register();

    const anonymous = await request(app)
      .put("/api/auth/password")
      .send({ currentPassword: alice.password, newPassword: "a brand new password" });
    const short = await request(app)
      .put("/api/auth/password")
      .set(auth(token))
      .send({ currentPassword: alice.password, newPassword: "short" });

    expect(anonymous.status).toBe(401);
    expect(short.status).toBe(400);
    expect(short.body.details[0].field).toBe("newPassword");
  });
});

describe("DELETE /api/auth/me", () => {
  it("deletes the account and its armies, and the share links stop working", async () => {
    const token = await register();
    const bobToken = await register(bob);
    const army = await request(app).post("/api/armies").set(auth(token)).send(sampleArmy);
    const share = await request(app).post(`/api/armies/${army.body.id}/share`).set(auth(token));
    await request(app).post("/api/armies").set(auth(bobToken)).send(sampleArmy);

    const wrong = await request(app).delete("/api/auth/me").set(auth(token)).send({ password: "nope" });
    expect(wrong.status).toBe(400);
    expect(await UserModel.countDocuments()).toBe(2);

    const res = await request(app).delete("/api/auth/me").set(auth(token)).send({ password: alice.password });
    expect(res.status).toBe(204);

    expect(await UserModel.exists({ email: "alice@example.com" })).toBeNull();
    expect((await request(app).get(`/api/shared/${share.body.shareId}`)).status).toBe(404);
    expect((await request(app).get("/api/auth/me").set(auth(token))).status).toBe(401);
    // The old token can no longer save armies for the deleted account
    expect((await request(app).post("/api/armies").set(auth(token)).send(sampleArmy)).status).toBe(401);
    // Bob and his army are untouched
    expect(await ArmyModel.countDocuments()).toBe(1);
    expect((await request(app).get("/api/armies").set(auth(bobToken))).body).toHaveLength(1);
  });

  it("refuses to change or delete the shared demo account", async () => {
    const demo = await request(app).post("/api/auth/demo");
    expect(demo.body.user.isDemo).toBe(true);

    const del = await request(app).delete("/api/auth/me").set(auth(demo.body.token)).send({ password: "anything" });
    const change = await request(app)
      .put("/api/auth/password")
      .set(auth(demo.body.token))
      .send({ currentPassword: "anything", newPassword: "a brand new password" });

    expect([del.status, change.status]).toEqual([403, 403]);
    expect(await UserModel.countDocuments()).toBe(1);
  });
});
