import React from "react";
import { Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import UnitDetailsScreen from "./UnitDetailsScreen";
import { ArmyProvider } from "../context/ArmyContext";
import type { RootStackParamList } from "../types";

const navigation = { goBack: jest.fn() };

const farseer: RootStackParamList["UnitDetails"] = {
  id: "7",
  name: "Farseer",
  faction: "Aeldari",
  role: "HQ",
  points: 70,
  keywords: ["Character", "Psyker"],
};

async function renderDetails(params: RootStackParamList["UnitDetails"]) {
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
    expect(screen.getByText("Psyker")).toBeOnTheScreen();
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
