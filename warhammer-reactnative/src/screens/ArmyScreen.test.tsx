import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import ArmyScreen from "./ArmyScreen";
import { ArmyProvider } from "../context/ArmyContext";
import { saveArmy, type SavedArmy } from "../storage";

const navigation = { navigate: jest.fn(), goBack: jest.fn() };
const boyz = { id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 };
const tyrant = { id: "2", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230 };

async function renderArmy(saved: SavedArmy) {
  await saveArmy(saved);
  await render(
    <ArmyProvider>
      <ArmyScreen navigation={navigation as never} route={{ key: "Army", name: "Army" }} />
    </ArmyProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe("ArmyScreen", () => {
  it("groups identical units and shows the total against the limit", async () => {
    await renderArmy({ units: [boyz, boyz, tyrant], pointLimit: 1000 });

    expect(await screen.findByLabelText("Boyz ×2")).toBeOnTheScreen();
    expect(screen.getByLabelText("Hive Tyrant ×1")).toBeOnTheScreen();
    expect(screen.getByText("170 pts")).toBeOnTheScreen();
    expect(screen.getByText("3 Units • 2 datasheets")).toBeOnTheScreen();
  });

  it("adds and removes one unit with the stepper", async () => {
    await renderArmy({ units: [boyz], pointLimit: null });
    await screen.findByLabelText("Boyz ×1");

    await fireEvent.press(screen.getByLabelText("Add 1"));
    expect(screen.getByLabelText("Boyz ×2")).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText("Remove 1"));
    await fireEvent.press(screen.getByLabelText("Remove 1"));
    expect(screen.getByText("No units added yet")).toBeOnTheScreen();
  });

  it("warns when the army is over the chosen limit", async () => {
    await renderArmy({ units: [tyrant, tyrant, tyrant], pointLimit: 500 });

    expect(await screen.findByText("190 pts over the 500 pt limit")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "1000 pts" }));
    expect(screen.queryByText(/over the/)).not.toBeOnTheScreen();
  });

  it("sends an empty army back to the faction list", async () => {
    await renderArmy({ units: [], pointLimit: null });

    await fireEvent.press(await screen.findByText("Browse factions"));
    expect(navigation.navigate).toHaveBeenCalledWith("Factions");
  });

  it("copies the army list as text and confirms it", async () => {
    const setString = jest.spyOn(Clipboard, "setStringAsync").mockResolvedValue(true);
    await renderArmy({ units: [boyz, boyz], pointLimit: 500 });

    await fireEvent.press(await screen.findByText("Copy list"));

    expect(setString).toHaveBeenCalledWith(
      expect.stringContaining("Warhammer 40K Army: 170 / 500 pts (2 units)"),
    );
    expect(setString.mock.calls[0][0]).toContain("- 2x Boyz: 170 pts");
    expect(await screen.findByText("Copied!")).toBeOnTheScreen();
  });
});
