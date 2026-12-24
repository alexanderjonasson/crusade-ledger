import React from "react";
import { Linking } from "react-native";
import axios, { AxiosError } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import UnitDetailsScreen from "./UnitDetailsScreen";
import { ArmyProvider } from "../context/ArmyContext";
import type { RootStackParamList, Unit } from "../types";

const navigation = { goBack: jest.fn(), setParams: jest.fn() };

const farseer: Unit = {
  _id: "7",
  name: "Farseer",
  faction: "Aeldari",
  role: "HQ",
  points: 70,
  keywords: ["Character", "Psyker"],
};

const renderDetails = (unit: Unit) => renderParams({ id: unit._id, unit });

async function renderParams(params: RootStackParamList["UnitDetails"]) {
  await render(
    <ArmyProvider>
      <UnitDetailsScreen
        navigation={navigation as never}
        route={{ key: "UnitDetails", name: "UnitDetails", params }}
      />
    </ArmyProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
});

describe("UnitDetailsScreen", () => {
  it("shows the unit's faction, role, points and keywords", async () => {
    await renderDetails(farseer);

    expect(screen.getByText("Farseer")).toBeOnTheScreen();
    expect(screen.getByText("Aeldari")).toBeOnTheScreen();
    expect(screen.getByText("70 pts")).toBeOnTheScreen();
    expect(screen.getByText("Character, Psyker")).toBeOnTheScreen();
  });

  it("loads the unit when a link only has its id", async () => {
    const get = jest.spyOn(axios, "get").mockResolvedValue({ data: farseer });
    await renderParams({ id: "7" });

    expect(get.mock.calls[0][0]).toMatch(/\/api\/units\/7$/);
    await waitFor(() => expect(navigation.setParams).toHaveBeenCalledWith({ unit: farseer }));
  });

  it("says when the unit in the link is gone", async () => {
    const response = { status: 404 } as AxiosError["response"];
    jest.spyOn(axios, "get").mockRejectedValue(new AxiosError("Not found", undefined, undefined, undefined, response));
    await renderParams({ id: "7" });

    expect(await screen.findByText("This unit is not in the list any more.")).toBeOnTheScreen();
  });

  it("searches the Warhammer store when the unit has no store link", async () => {
    await renderDetails(farseer);

    await fireEvent.press(screen.getByText("Find in Warhammer Store"));

    expect(Linking.openURL).toHaveBeenCalledWith(
      "https://www.warhammer.com/en-GB/plp?search=Farseer",
    );
  });

  it("opens the unit's own store page when it has one", async () => {
    const storeUrl = "https://www.warhammer.com/en-GB/shop/farseer";
    await renderDetails({ ...farseer, storeUrl });

    await fireEvent.press(screen.getByText("View in Warhammer Store"));

    expect(Linking.openURL).toHaveBeenCalledWith(storeUrl);
  });

  it("adds the unit to the army and shows how many are in it", async () => {
    await renderDetails(farseer);

    await fireEvent.press(screen.getByRole("button", { name: /Add to Army$/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Add to Army/ }));

    expect(screen.getByText("Add to Army (2 in army)")).toBeOnTheScreen();
  });
});
