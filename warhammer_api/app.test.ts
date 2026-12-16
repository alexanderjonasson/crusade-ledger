import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "./app";
import { connectDB } from "./db";
import { UnitModel } from "./models/warhammer";

// The tests never touch a real database: both the connection and the
// model are replaced with mocks.
vi.mock("./db", () => ({ connectDB: vi.fn() }));
vi.mock("./models/warhammer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./models/warhammer")>()),
  UnitModel: { find: vi.fn(), findById: vi.fn(), aggregate: vi.fn() },
}));

const units = [
  { _id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: ["Infantry"] },
  { _id: "2", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230, keywords: ["Monster"] },
];
const VALID_ID = "64b7f0c2a1b2c3d4e5f6a7b8";

const sort = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(connectDB).mockResolvedValue({} as never);
  sort.mockResolvedValue(units);
  vi.mocked(UnitModel.find).mockReturnValue({ sort } as never);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("GET /", () => {
  it("reports that the API is running", async () => {
    const res = await request(app).get("/");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "Warhammer 40k API is running" });
  });
});

describe("GET /api/units", () => {
  it("returns every unit sorted by faction and then name", async () => {
    const res = await request(app).get("/api/units");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(units);
    expect(connectDB).toHaveBeenCalledOnce();
    expect(UnitModel.find).toHaveBeenCalledWith({});
    expect(sort).toHaveBeenCalledWith({ faction: 1, name: 1 });
  });

  it("filters by faction", async () => {
    const res = await request(app).get("/api/units").query({ faction: "T'au Empire" });

    expect(res.status).toBe(200);
    expect(UnitModel.find).toHaveBeenCalledWith({ faction: "T'au Empire" });
  });

  it("rejects a faction given more than once", async () => {
    const res = await request(app).get("/api/units?faction=Orks&faction=Tyranids");

    expect(res.status).toBe(400);
    expect(UnitModel.find).not.toHaveBeenCalled();
  });

  it("allows requests from other origins (CORS)", async () => {
    const res = await request(app).get("/api/units").set("Origin", "https://example.com");

    expect(res.headers["access-control-allow-origin"]).toBe("*");
  });

  it("returns 500 without leaking details when the database is down", async () => {
    vi.mocked(connectDB).mockRejectedValue(new Error("bad auth : authentication failed"));

    const res = await request(app).get("/api/units");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Could not fetch units" });
    expect(JSON.stringify(res.body)).not.toContain("auth");
  });

  it("returns 500 when the query fails", async () => {
    sort.mockRejectedValue(new Error("query failed"));

    const res = await request(app).get("/api/units");

    expect(res.status).toBe(500);
  });
});

describe("GET /api/units/:id", () => {
  it("returns the unit", async () => {
    vi.mocked(UnitModel.findById).mockResolvedValue(units[0] as never);

    const res = await request(app).get(`/api/units/${VALID_ID}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(units[0]);
    expect(UnitModel.findById).toHaveBeenCalledWith(VALID_ID);
  });

  it("returns 404 when the unit does not exist", async () => {
    vi.mocked(UnitModel.findById).mockResolvedValue(null as never);

    const res = await request(app).get(`/api/units/${VALID_ID}`);

    expect(res.status).toBe(404);
  });

  it("returns 400 for an id that is not a valid MongoDB id", async () => {
    const res = await request(app).get("/api/units/not-an-id");

    expect(res.status).toBe(400);
    expect(UnitModel.findById).not.toHaveBeenCalled();
  });
});

describe("GET /api/factions", () => {
  it("returns each faction with its unit count", async () => {
    const factions = [
      { name: "Orks", unitCount: 8 },
      { name: "Tyranids", unitCount: 8 },
    ];
    vi.mocked(UnitModel.aggregate).mockResolvedValue(factions as never);

    const res = await request(app).get("/api/factions");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(factions);
  });

  it("returns 500 when the database fails", async () => {
    vi.mocked(UnitModel.aggregate).mockRejectedValue(new Error("down"));

    const res = await request(app).get("/api/factions");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Could not fetch factions" });
  });
});

describe("request bodies the JSON parser rejects", () => {
  it("answers broken JSON with 400 instead of a server error", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": "a@b.se",');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "The request body is not valid JSON" });
  });

  it("answers a body over the size limit with 413", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ padding: "x".repeat(200_000) }));

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: "The request body is too large" });
  });
});
