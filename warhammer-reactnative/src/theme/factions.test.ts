import { ALLEGIANCES, getFactionInfo, groupByAllegiance } from "./factions";

describe("groupByAllegiance", () => {
  it("puts factions in their allegiance, in the allegiance's own order", () => {
    const sections = groupByAllegiance([
      { name: "Tyranids" },
      { name: "Death Guard" },
      { name: "Grey Knights" },
      { name: "Space Marines" },
    ]);

    expect(sections.map((s) => [s.allegiance.name, s.factions.map((f) => f.name)])).toEqual([
      ["Imperium", ["Space Marines", "Grey Knights"]],
      ["Chaos", ["Death Guard"]],
      ["Xenos", ["Tyranids"]],
    ]);
  });

  it("collects unknown factions under Other and drops empty sections", () => {
    const sections = groupByAllegiance([{ name: "Squats" }]);
    expect(sections.map((s) => s.allegiance.name)).toEqual(["Other"]);
  });

  it("keeps any extra data on each faction", () => {
    const [section] = groupByAllegiance([{ name: "Orks", unitCount: 8 }]);
    expect(section.factions[0].unitCount).toBe(8);
  });
});

describe("faction theme", () => {
  it("gives every faction in an allegiance its own colour and icon", () => {
    const all = ALLEGIANCES.flatMap((a) => a.factions);
    const missingTheme = all.filter(
      (name) => getFactionInfo(name).tagline === "Warriors of the 41st millennium.",
    );
    expect(missingTheme).toEqual([]);
    expect(new Set(all).size).toBe(all.length); // no faction is in two allegiances
  });
});
