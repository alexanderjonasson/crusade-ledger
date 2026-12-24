import React from "react";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import UnitsScreen from "./UnitsScreen";
import { ArmyProvider } from "../context/ArmyContext";
import type { Unit } from "../types";

jest.mock("axios");
const mockedGet = axios.get as jest.MockedFunction<typeof axios.get>;

const units: Unit[] = [
  { _id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: ["Infantry"] },
  { _id: "2", name: "Warboss", faction: "Orks", role: "HQ", points: 80, keywords: ["Character"] },
  { _id: "3", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230, keywords: ["Monster"] },
];

const navigation = { navigate: jest.fn(), goBack: jest.fn() };

async function renderUnits(faction?: string) {
  await render(
    <ArmyProvider>
      {/* Only the navigation calls the screen uses matter in these tests */}
      <UnitsScreen
        navigation={navigation as never}
        route={{ key: "Units", name: "Units", params: { faction } }}
      />
    </ArmyProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockedGet.mockResolvedValue({ data: units });
});

describe("UnitsScreen with every unit", () => {
  it("lists the units from the API", async () => {
    await renderUnits();

    expect(await screen.findByText("Boyz")).toBeOnTheScreen();
    expect(screen.getByText("Warboss")).toBeOnTheScreen();
    expect(screen.getByText("Hive Tyrant")).toBeOnTheScreen();
    expect(screen.getByText("All Units")).toBeOnTheScreen();
    expect(mockedGet).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/units$/),
      expect.objectContaining({ params: undefined }),
    );
  });

  it("filters by faction chip and clears the filter again", async () => {
    await renderUnits();
    await screen.findByText("Boyz");

    await fireEvent.press(screen.getByRole("button", { name: "Tyranids" }));
    expect(screen.getByText("Hive Tyrant")).toBeOnTheScreen();
    expect(screen.queryByText("Boyz")).not.toBeOnTheScreen();
    expect(screen.getByText("1 of 3 units")).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Clear filters"));
    expect(screen.getByText("Boyz")).toBeOnTheScreen();
  });

  it("searches by keyword and shows a message when nothing matches", async () => {
    await renderUnits();
    await screen.findByText("Boyz");
    const search = screen.getByLabelText("Search units");

    await fireEvent.changeText(search, "character");
    expect(screen.getByText("Warboss")).toBeOnTheScreen();
    expect(screen.queryByText("Boyz")).not.toBeOnTheScreen();

    await fireEvent.changeText(search, "eldar");
    expect(screen.getByText("No units match your filters.")).toBeOnTheScreen();
  });

  it("updates the army summary when units are added", async () => {
    await renderUnits();
    await screen.findByText("Boyz");

    const addButtons = screen.getAllByText("Add to Army");
    await fireEvent.press(addButtons[0]);
    await fireEvent.press(addButtons[0]);

    expect(screen.getByText(/2 units/)).toBeOnTheScreen();
    expect(screen.getByText(/170 pts/)).toBeOnTheScreen();
  });

  it("opens the details screen with the unit's data", async () => {
    await renderUnits();
    await fireEvent.press(await screen.findByText("Hive Tyrant"));

    expect(navigation.navigate).toHaveBeenCalledWith(
      "UnitDetails",
      { id: "3", unit: expect.objectContaining({ name: "Hive Tyrant", points: 230, keywords: ["Monster"] }) },
    );
  });

  it("shows an error with a working retry button when the API fails", async () => {
    mockedGet.mockRejectedValueOnce(new Error("Network error"));
    await renderUnits();

    expect(await screen.findByText(/Could not load units/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Try again"));
    expect(await screen.findByText("Boyz")).toBeOnTheScreen();
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });
});

describe("UnitsScreen for one faction", () => {
  beforeEach(() => {
    mockedGet.mockResolvedValue({ data: units.filter((unit) => unit.faction === "Orks") });
  });

  it("asks the API for that faction and shows its name", async () => {
    await renderUnits("Orks");

    expect(await screen.findByText("Boyz")).toBeOnTheScreen();
    expect(screen.getByText("Orks")).toBeOnTheScreen();
    expect(mockedGet).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/units$/),
      expect.objectContaining({ params: { faction: "Orks" } }),
    );
  });

  it("hides the faction chips but keeps the role chips", async () => {
    await renderUnits("Orks");
    await screen.findByText("Boyz");

    expect(screen.queryByRole("button", { name: "Tyranids" })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "HQ" }));
    expect(screen.getByText("Warboss")).toBeOnTheScreen();
    expect(screen.queryByText("Boyz")).not.toBeOnTheScreen();
  });

  it("goes back to the faction list", async () => {
    await renderUnits("Orks");
    await fireEvent.press(await screen.findByRole("button", { name: "Back" }));

    expect(navigation.goBack).toHaveBeenCalled();
  });

  it("opens the army builder from the army summary", async () => {
    await renderUnits("Orks");
    await fireEvent.press(await screen.findByRole("button", { name: "Go to Army Builder" }));

    expect(navigation.navigate).toHaveBeenCalledWith("Army");
  });
});
