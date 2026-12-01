import { getStoreUrl } from "./store";

describe("getStoreUrl", () => {
  it("uses the unit's own store page when it has one", () => {
    const storeUrl = "https://www.warhammer.com/en-GB/shop/boyz";
    expect(getStoreUrl({ name: "Boyz", storeUrl })).toBe(storeUrl);
  });

  it("falls back to a store search for the unit's name", () => {
    expect(getStoreUrl({ name: "Farseer" })).toBe(
      "https://www.warhammer.com/en-GB/plp?search=Farseer",
    );
  });

  it("encodes names with spaces and special characters", () => {
    expect(getStoreUrl({ name: "Commander in Coldstar Battlesuit" })).toBe(
      "https://www.warhammer.com/en-GB/plp?search=Commander%20in%20Coldstar%20Battlesuit",
    );
    expect(getStoreUrl({ name: "Kâhl & Co" })).toContain("search=K%C3%A2hl%20%26%20Co");
  });
});
