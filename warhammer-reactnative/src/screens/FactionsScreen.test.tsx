import React from "react";
import { Linking } from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import FactionsScreen from "./FactionsScreen";
import { Providers } from "../test-utils";
import { saveArmy } from "../storage";
import type { Faction } from "../types";

jest.mock("axios");
const mockedGet = axios.get as jest.MockedFunction<typeof axios.get>;

const factions: Faction[] = [
  { name: "Orks", unitCount: 8 },
  { name: "Space Marines", unitCount: 9 },
  { name: "Tyranids", unitCount: 6 },
  { name: "Squats", unitCount: 1 },
];

const navigation = { navigate: jest.fn() };

async function renderFactions() {
  await render(
    <Providers>
      <FactionsScreen
        navigation={navigation as never}
        route={{ key: "Factions", name: "Factions" }}
      />
    </Providers>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockedGet.mockResolvedValue({ data: factions });
});

describe("FactionsScreen", () => {
  it("shows the totals in the introduction", async () => {
    await renderFactions();

    expect(await screen.findByText("Crusade Ledger")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "A Warhammer 40,000 army builder. Look through 4 factions and 24 units, then build an army for a 500, 1000 or 2000 point game.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Search all 24 units")).toBeOnTheScreen();
  });

  it("groups factions by allegiance, with unknown factions under Other", async () => {
    await renderFactions();
    await screen.findByText("Orks");

    expect(screen.getByText("Imperium")).toBeOnTheScreen();
    expect(screen.getByText("Xenos")).toBeOnTheScreen();
    expect(screen.getByText("Other")).toBeOnTheScreen();
    // No faction in the test data belongs to Chaos, so that section is hidden
    expect(screen.queryByText("Chaos")).not.toBeOnTheScreen();
    expect(screen.getByText("2 factions")).toBeOnTheScreen(); // Xenos: Orks + Tyranids
  });

  it("shows each faction's description and unit count", async () => {
    await renderFactions();

    expect(await screen.findByText(/green tide/)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Space Marines, 9 units" })).toHaveTextContent(/9\s*units/);
    expect(screen.getByText("Warriors of the 41st millennium.")).toBeOnTheScreen();
  });

  it("lets a long faction name wrap to a second line instead of cutting it off", async () => {
    await renderFactions();

    expect((await screen.findByText("Space Marines")).props.numberOfLines).toBe(2);
  });

  it("opens a faction's units", async () => {
    await renderFactions();
    await fireEvent.press(await screen.findByRole("button", { name: "Tyranids, 6 units" }));

    expect(navigation.navigate).toHaveBeenCalledWith("Units", { faction: "Tyranids" });
  });

  it("opens every unit from the search button", async () => {
    await renderFactions();
    await fireEvent.press(await screen.findByText("Search"));

    expect(navigation.navigate).toHaveBeenCalledWith("Units", { query: undefined });
  });

  it("opens the unit list with what was typed in the search", async () => {
    await renderFactions();
    const search = await screen.findByLabelText("Search all 24 units");
    await fireEvent.changeText(search, " boyz ");
    await fireEvent(search, "submitEditing");

    expect(navigation.navigate).toHaveBeenCalledWith("Units", { query: "boyz" });
  });

  it("shows the saved army on the army button", async () => {
    await saveArmy({
      units: [{ id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 }],
      pointLimit: 500,
    });
    await renderFactions();

    await fireEvent.press(await screen.findByText("Your army: 1 unit, 85 / 500 pts"));
    expect(navigation.navigate).toHaveBeenCalledWith("Army");
  });

  it("links to the source code on GitHub", async () => {
    jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderFactions();

    await fireEvent.press(await screen.findByText("View the source on GitHub"));
    expect(Linking.openURL).toHaveBeenCalledWith(
      "https://github.com/alexanderjonasson/crusade-ledger",
    );
  });

  it("shows an error with a working retry button when the API fails", async () => {
    mockedGet.mockRejectedValueOnce(new Error("Network error"));
    await renderFactions();

    expect(await screen.findByText(/Could not load factions/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Try again"));
    expect(await screen.findByText("Orks")).toBeOnTheScreen();
  });
});
