import React from "react";
import { AxiosError, type AxiosResponse } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import SharedArmyScreen from "./SharedArmyScreen";
import { Providers } from "../test-utils";
import { accountsApi, type SharedArmyRecord } from "../auth/accountsApi";
import { loadArmy, saveArmy } from "../storage";

jest.mock("../auth/accountsApi", () => ({
  ...jest.requireActual("../auth/accountsApi"),
  accountsApi: { getSharedArmy: jest.fn(), me: jest.fn() },
}));
const api = jest.mocked(accountsApi);

const tyrant = { id: "t", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230 };
const gants = { id: "g", name: "Termagants", faction: "Tyranids", role: "Battleline", points: 60 };

const shared: SharedArmyRecord = {
  name: "Hive Fleet Kraken",
  ownerName: "Alice",
  units: [tyrant, gants, gants],
  pointLimit: 1000,
  totalPoints: 350,
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: jest.fn(() => false) };

async function renderShared(shareId = "abcdefghijklmnop") {
  await render(
    <Providers>
      <SharedArmyScreen
        navigation={navigation as never}
        route={{ key: "SharedArmy", name: "SharedArmy", params: { shareId } }}
      />
    </Providers>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  api.getSharedArmy.mockResolvedValue(shared);
});

describe("SharedArmyScreen", () => {
  it("shows the shared army, who built it and its units", async () => {
    await renderShared("abcdefghijklmnop");

    expect(await screen.findByText("Hive Fleet Kraken")).toBeOnTheScreen();
    expect(api.getSharedArmy).toHaveBeenCalledWith("abcdefghijklmnop");
    expect(screen.getByText("Alice")).toBeOnTheScreen();
    expect(screen.getByLabelText("2 copies")).toBeOnTheScreen(); // Termagants grouped
    expect(screen.getByText("120 pts")).toBeOnTheScreen();
  });

  it("loads the army into the visitor's own army builder", async () => {
    await renderShared();
    await fireEvent.press(await screen.findByRole("button", { name: "Use this army" }));

    expect(navigation.navigate).toHaveBeenCalledWith("Army");
    await waitFor(async () => {
      const saved = await loadArmy();
      expect(saved.units).toEqual([tyrant, gants, gants]);
      expect(saved.pointLimit).toBe(1000);
      // A copy: saving it creates the visitor's own army, never touches the original
      expect(saved.linked).toBeNull();
    });
  });

  it("asks before replacing an army that isn't saved", async () => {
    await saveArmy({ units: [gants], pointLimit: null, unsaved: true });
    await renderShared();

    await fireEvent.press(await screen.findByRole("button", { name: "Use this army" }));
    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeOnTheScreen();
    expect((await loadArmy()).units).toEqual([gants]);

    await fireEvent.press(screen.getByRole("button", { name: "Replace my army" }));
    expect(navigation.navigate).toHaveBeenCalledWith("Army");
    await waitFor(async () => expect((await loadArmy()).units).toEqual([tyrant, gants, gants]));
  });

  it("copies the army list as text", async () => {
    const setString = jest.spyOn(Clipboard, "setStringAsync").mockResolvedValue(true);
    await renderShared();

    await fireEvent.press(await screen.findByText("Copy list"));

    expect(setString.mock.calls[0][0]).toContain("- 2x Termagants: 120 pts");
    expect(await screen.findByText("Copied!")).toBeOnTheScreen();
  });

  it("explains when the link no longer works", async () => {
    api.getSharedArmy.mockRejectedValue(
      new AxiosError("Not found", "404", undefined, undefined, {
        status: 404,
        data: { error: "This link doesn't lead to a shared army" },
      } as AxiosResponse),
    );
    await renderShared();

    expect(await screen.findByText("This link doesn't lead to a shared army")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Browse factions" }));
    expect(navigation.navigate).toHaveBeenCalledWith("Factions");
  });

  it("goes to the start page when opened straight from a link", async () => {
    await renderShared();
    await fireEvent.press(await screen.findByRole("button", { name: "Back" }));

    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith("Factions");
  });
});
