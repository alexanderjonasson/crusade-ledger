import {
  EMPTY_FILTER,
  filterUnits,
  formatArmyList,
  getTotalPoints,
  groupArmyUnits,
  isOverLimit,
  removeOne,
  uniqueValues,
} from "./army";
import type { ArmyUnit, Unit } from "../types";

const boyz: ArmyUnit = { id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 };
const warboss: ArmyUnit = { id: "2", name: "Warboss", faction: "Orks", role: "HQ", points: 80 };

const units: Unit[] = [
  { _id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: ["Infantry"] },
  { _id: "2", name: "Warboss", faction: "Orks", role: "HQ", points: 80, keywords: ["Character"] },
  { _id: "3", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230, keywords: ["Monster", "Character"] },
  { _id: "4", name: "Termagants", faction: "Tyranids", role: "Battleline", points: 60, keywords: ["Infantry", "Swarm"] },
];

const names = (list: Unit[]) => list.map((unit) => unit.name);

describe("getTotalPoints", () => {
  it("is 0 for an empty army", () => {
    expect(getTotalPoints([])).toBe(0);
  });

  it("adds up every unit, including duplicates", () => {
    expect(getTotalPoints([boyz, boyz, warboss])).toBe(250);
  });
});

describe("groupArmyUnits", () => {
  it("counts duplicates and keeps the order units were first added", () => {
    const grouped = groupArmyUnits([warboss, boyz, warboss, boyz, boyz]);
    expect(grouped.map((unit) => [unit.name, unit.count])).toEqual([
      ["Warboss", 2],
      ["Boyz", 3],
    ]);
  });

  it("does not change the units it was given", () => {
    const army = [boyz, boyz];
    groupArmyUnits(army);
    expect(army).toEqual([boyz, boyz]);
  });
});

describe("removeOne", () => {
  it("removes only one copy of a unit", () => {
    expect(removeOne([boyz, warboss, boyz], "1")).toEqual([boyz, warboss]);
  });

  it("returns the same list when the unit is not in the army", () => {
    const army = [boyz];
    expect(removeOne(army, "missing")).toBe(army);
  });
});

describe("isOverLimit", () => {
  it("is never over when there is no limit", () => {
    expect(isOverLimit(10_000, null)).toBe(false);
  });

  it("allows exactly the limit but not more", () => {
    expect(isOverLimit(500, 500)).toBe(false);
    expect(isOverLimit(501, 500)).toBe(true);
  });
});

describe("uniqueValues", () => {
  it("returns sorted values without duplicates", () => {
    expect(uniqueValues(units, "faction")).toEqual(["Orks", "Tyranids"]);
    expect(uniqueValues(units, "role")).toEqual(["Battleline", "HQ"]);
  });
});

describe("filterUnits", () => {
  it("returns every unit with an empty filter", () => {
    expect(filterUnits(units, EMPTY_FILTER)).toHaveLength(4);
  });

  it("filters by faction and role together", () => {
    const result = filterUnits(units, { query: "", faction: "Tyranids", role: "HQ" });
    expect(names(result)).toEqual(["Hive Tyrant"]);
  });

  it("searches names case-insensitively and ignores surrounding spaces", () => {
    const result = filterUnits(units, { ...EMPTY_FILTER, query: "  BOSS " });
    expect(names(result)).toEqual(["Warboss"]);
  });

  it("searches keywords", () => {
    const result = filterUnits(units, { ...EMPTY_FILTER, query: "character" });
    expect(names(result)).toEqual(["Warboss", "Hive Tyrant"]);
  });

  it("combines search with chips", () => {
    const result = filterUnits(units, { query: "infantry", faction: "Orks", role: null });
    expect(names(result)).toEqual(["Boyz"]);
  });
});

describe("formatArmyList", () => {
  const tyrant: ArmyUnit = { id: "3", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230 };

  it("says so when the army is empty", () => {
    expect(formatArmyList([], null)).toBe("Warhammer 40K Army: no units yet");
  });

  it("groups by faction and role, in table order, with counts and totals", () => {
    const text = formatArmyList([boyz, tyrant, boyz, warboss], 1000);

    expect(text).toBe(
      [
        "Warhammer 40K Army: 480 / 1000 pts (4 units)",
        "",
        "ORKS",
        "HQ",
        "- Warboss: 80 pts",
        "Battleline",
        "- 2x Boyz: 170 pts",
        "",
        "TYRANIDS",
        "HQ",
        "- Hive Tyrant: 230 pts",
      ].join("\n"),
    );
  });

  it("leaves out the limit when there is none and uses the singular for one unit", () => {
    expect(formatArmyList([boyz], null).split("\n")[0]).toBe(
      "Warhammer 40K Army: 85 pts (1 unit)",
    );
  });
});
