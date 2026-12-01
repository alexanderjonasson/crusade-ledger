import AsyncStorage from "@react-native-async-storage/async-storage";
import { loadArmy, saveArmy } from "./storage";

const STORAGE_KEY = "warhammer-army-builder/army";
const boyz = { id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 };

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("army storage", () => {
  it("gives an empty army when nothing is saved", async () => {
    expect(await loadArmy()).toEqual({ units: [], pointLimit: null });
  });

  it("restores what was saved", async () => {
    await saveArmy({ units: [boyz, boyz], pointLimit: 1000 });
    expect(await loadArmy()).toEqual({ units: [boyz, boyz], pointLimit: 1000 });
  });

  it("gives an empty army when the saved data is not valid JSON", async () => {
    await AsyncStorage.setItem(STORAGE_KEY, "{not json");
    expect(await loadArmy()).toEqual({ units: [], pointLimit: null });
  });

  it("drops malformed units and unknown point limits", async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ units: [boyz, { id: "2", name: "Broken" }], pointLimit: 1234 }),
    );
    expect(await loadArmy()).toEqual({ units: [boyz], pointLimit: null });
  });
});
