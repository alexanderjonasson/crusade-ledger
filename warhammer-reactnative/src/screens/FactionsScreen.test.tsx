import React from "react";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import FactionsScreen from "./FactionsScreen";
import { ArmyProvider } from "../context/ArmyContext";
import type { Faction } from "../types";

jest.mock("axios");
const mockedGet = axios.get as jest.MockedFunction<typeof axios.get>;

const factions: Faction[] = [
  { name: "Orks", unitCount: 8 },
  { name: "Tyranids", unitCount: 6 },
  { name: "Squats", unitCount: 1 },
];

const navigation = { navigate: jest.fn() };

async function renderFactions() {
  await render(
    <ArmyProvider>
      <FactionsScreen
        navigation={navigation as never}
        route={{ key: "Factions", name: "Factions" }}
      />
    </ArmyProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockedGet.mockResolvedValue({ data: factions });
});

describe("FactionsScreen", () => {
  it("shows every faction with its description and unit count", async () => {
    await renderFactions();

    expect(await screen.findByText("Orks")).toBeOnTheScreen();
    expect(screen.getByText(/green tide/)).toBeOnTheScreen();
    expect(screen.getByText("8 units")).toBeOnTheScreen();
    expect(screen.getByText("Tyranids")).toBeOnTheScreen();
  });

  it("still shows a faction the app has no theme for", async () => {
    await renderFactions();

    expect(await screen.findByText("Squats")).toBeOnTheScreen();
    expect(screen.getByText("Warriors of the 41st millennium.")).toBeOnTheScreen();
  });

  it("totals the units for the search-all button", async () => {
    await renderFactions();

    expect(await screen.findByText("Search all 15 units across 3 factions")).toBeOnTheScreen();
  });

  it("opens a faction's units", async () => {
    await renderFactions();
    await fireEvent.press(await screen.findByRole("button", { name: "Tyranids, 6 units" }));

    expect(navigation.navigate).toHaveBeenCalledWith("Units", { faction: "Tyranids" });
  });

  it("opens every unit from the search button", async () => {
    await renderFactions();
    await fireEvent.press(await screen.findByText(/Search all/));

    expect(navigation.navigate).toHaveBeenCalledWith("Units", {});
  });

  it("shows an error with a working retry button when the API fails", async () => {
    mockedGet.mockRejectedValueOnce(new Error("Network error"));
    await renderFactions();

    expect(await screen.findByText(/Could not load factions/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Try again"));
    expect(await screen.findByText("Orks")).toBeOnTheScreen();
  });
});
