import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "./app";
import { connectDB } from "./db";
import { UnitModel } from "./models/warhammer";

// The tests never touch a real database: both the connection and the
// model are replaced with mocks.
vi.mock("./db", () => ({ connectDB: vi.fn() }));
vi.mock("./models/warhammer", () => ({ UnitModel: { find: vi.fn() } }));

const units = [
  { _id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: ["Infantry"] },
  { _id: "2", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230, keywords: ["Monster"] },
];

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
    expect(sort).toHaveBeenCalledWith({ faction: 1, name: 1 });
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
