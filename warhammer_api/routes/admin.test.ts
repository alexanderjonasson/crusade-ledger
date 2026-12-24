// Integration tests for the admin unit routes, against an in-memory MongoDB
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../app";
import { UserModel } from "../models/user";
import { UnitModel } from "../models/warhammer";
import { setUserRole } from "../lib/userRoles";

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri("warhammer-admin-test");
  process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters-long";
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  if (mongoose.connection.readyState === 1) {
    await UserModel.deleteMany({});
    await UnitModel.deleteMany({});
    await UnitModel.syncIndexes();
  }
});

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function registerAs(role: "user" | "admin", email = `${role}@example.com`) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email, password: "long enough password", displayName: role });
  if (role === "admin") await setUserRole(email, "admin");
  return res.body.token as string;
}

const newUnit = {
  name: "Lictor",
  faction: "Tyranids",
  role: "Elite",
  points: 60,
  keywords: ["Infantry"],
};

describe("changing units", () => {
  it("is refused without a login, and for normal users", async () => {
    const userToken = await registerAs("user");

    const anonymous = await request(app).post("/api/units").send(newUnit);
    const asUser = await request(app).post("/api/units").set(auth(userToken)).send(newUnit);

    expect(anonymous.status).toBe(401);
    expect(asUser.status).toBe(403);
    expect(await UnitModel.countDocuments()).toBe(0);
  });

  it("lets an admin add, edit and delete a unit, and everyone sees the change", async () => {
    const token = await registerAs("admin");

    const created = await request(app).post("/api/units").set(auth(token)).send(newUnit);
    expect(created.status).toBe(201);
    const id = created.body._id;

    const publicList = await request(app).get("/api/units").query({ faction: "Tyranids" });
    expect(publicList.body.map((u: { name: string }) => u.name)).toContain("Lictor");

    const updated = await request(app)
      .put(`/api/units/${id}`)
      .set(auth(token))
      .send({ ...newUnit, points: 75, storeUrl: "https://www.warhammer.com/en-GB/shop/lictor" });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ points: 75, storeUrl: "https://www.warhammer.com/en-GB/shop/lictor" });

    const removedLink = await request(app)
      .put(`/api/units/${id}`)
      .set(auth(token))
      .send({ ...newUnit, points: 75, storeUrl: "" });
    expect(removedLink.body.storeUrl).toBeUndefined();

    const deleted = await request(app).delete(`/api/units/${id}`).set(auth(token));
    expect(deleted.status).toBe(204);
    expect(await UnitModel.countDocuments()).toBe(0);
  });

  it("stops working as soon as the admin role is taken away", async () => {
    const token = await registerAs("admin");
    await setUserRole("admin@example.com", "user");

    const res = await request(app).post("/api/units").set(auth(token)).send(newUnit);
    expect(res.status).toBe(403);
  });

  it("validates the unit and explains each problem", async () => {
    const token = await registerAs("admin");
    const res = await request(app)
      .post("/api/units")
      .set(auth(token))
      .send({ name: "", faction: "Tyranids", role: "Sidekick", points: 12.5, storeUrl: "https://evil.example.com" });

    expect(res.status).toBe(400);
    expect(res.body.details.map((d: { field: string }) => d.field).sort()).toEqual([
      "name",
      "points",
      "role",
      "storeUrl",
    ]);
  });

  it("treats an empty store link as no link, and rejects links that are not URLs", async () => {
    const token = await registerAs("admin");

    const empty = await request(app).post("/api/units").set(auth(token)).send({ ...newUnit, storeUrl: "" });
    const garbage = await request(app)
      .post("/api/units")
      .set(auth(token))
      .send({ ...newUnit, name: "Other", storeUrl: "not a link" });

    expect(empty.status).toBe(201);
    for (const storeUrl of ["javascript://www.warhammer.com/%0aalert(1)", "http://www.warhammer.com/x"]) {
      const refused = await request(app).post("/api/units").set(auth(token)).send({ ...newUnit, name: "Third", storeUrl });
      expect(refused.status, storeUrl).toBe(400);
      expect(refused.body.details[0].field).toBe("storeUrl");
    }
    expect(empty.body.storeUrl).toBeUndefined();
    expect(garbage.status).toBe(400);
    expect(garbage.body.details[0].field).toBe("storeUrl");
  });

  it("refuses a second unit with the same name in a faction", async () => {
    const token = await registerAs("admin");
    await request(app).post("/api/units").set(auth(token)).send(newUnit);

    const duplicate = await request(app).post("/api/units").set(auth(token)).send(newUnit);
    const otherFaction = await request(app)
      .post("/api/units")
      .set(auth(token))
      .send({ ...newUnit, faction: "Genestealer Cults" });

    expect(duplicate.status).toBe(409);
    expect(otherFaction.status).toBe(201);
  });

  it("answers 404 for units that do not exist", async () => {
    const token = await registerAs("admin");
    const missing = new mongoose.Types.ObjectId().toString();

    const results = [
      await request(app).put(`/api/units/${missing}`).set(auth(token)).send(newUnit),
      await request(app).delete(`/api/units/${missing}`).set(auth(token)),
      await request(app).delete("/api/units/not-an-id").set(auth(token)),
    ];
    expect(results.map((res) => res.status)).toEqual([404, 404, 404]);
  });
});

describe("setUserRole", () => {
  it("finds the account by email in any letter case, or returns null", async () => {
    await registerAs("user", "carol@example.com");

    const promoted = await setUserRole("  CAROL@example.com ", "admin");
    expect(promoted?.role).toBe("admin");
    expect(await setUserRole("nobody@example.com", "admin")).toBeNull();
  });
});
