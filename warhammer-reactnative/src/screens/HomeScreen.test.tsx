import React from "react";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import HomeScreen from "./HomeScreen";
import { ArmyProvider } from "../context/ArmyContext";
import type { Unit } from "../types";

jest.mock("axios");
const mockedGet = axios.get as jest.MockedFunction<typeof axios.get>;

const units: Unit[] = [
  { _id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: ["Infantry"] },
  { _id: "2", name: "Warboss", faction: "Orks", role: "HQ", points: 80, keywords: ["Character"] },
  { _id: "3", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230, keywords: ["Monster"] },
];

const navigation = { navigate: jest.fn() };

async function renderHome() {
  await render(
    <ArmyProvider>
      {/* Only the navigation calls the screen uses matter in these tests */}
      <HomeScreen navigation={navigation as never} route={{ key: "Home", name: "Home" }} />
    </ArmyProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockedGet.mockResolvedValue({ data: units });
});

describe("HomeScreen", () => {
  it("lists the units from the API", async () => {
    await renderHome();

    expect(await screen.findByText("Boyz")).toBeOnTheScreen();
    expect(screen.getByText("Warboss")).toBeOnTheScreen();
    expect(screen.getByText("Hive Tyrant")).toBeOnTheScreen();
  });

  it("filters by faction chip and clears the filter again", async () => {
    await renderHome();
    await screen.findByText("Boyz");

    await fireEvent.press(screen.getByRole("button", { name: "Tyranids" }));
    expect(screen.getByText("Hive Tyrant")).toBeOnTheScreen();
    expect(screen.queryByText("Boyz")).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Clear filters"));
    expect(screen.getByText("Boyz")).toBeOnTheScreen();
  });

  it("searches by keyword and shows a message when nothing matches", async () => {
    await renderHome();
    await screen.findByText("Boyz");
    const search = screen.getByLabelText("Search units");

    await fireEvent.changeText(search, "character");
    expect(screen.getByText("Warboss")).toBeOnTheScreen();
    expect(screen.queryByText("Boyz")).not.toBeOnTheScreen();

    await fireEvent.changeText(search, "eldar");
    expect(screen.getByText("No units match your filters.")).toBeOnTheScreen();
  });

  it("updates the army summary when units are added", async () => {
    await renderHome();
    await screen.findByText("Boyz");

    const addButtons = screen.getAllByText("Add to Army");
    await fireEvent.press(addButtons[0]);
    await fireEvent.press(addButtons[0]);

    expect(screen.getByText(/2 Units/)).toBeOnTheScreen();
    expect(screen.getByText(/170 pts/)).toBeOnTheScreen();
  });

  it("shows an error with a working retry button when the API fails", async () => {
    mockedGet.mockRejectedValueOnce(new Error("Network error"));
    await renderHome();

    expect(await screen.findByText(/Could not load units/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Try again"));
    expect(await screen.findByText("Boyz")).toBeOnTheScreen();
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });
});
