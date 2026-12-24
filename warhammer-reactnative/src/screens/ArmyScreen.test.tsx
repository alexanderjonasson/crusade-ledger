import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import ArmyScreen from "./ArmyScreen";
import { Providers } from "../test-utils";
import { AxiosError, type AxiosResponse } from "axios";
import * as SecureStore from "expo-secure-store";
import { accountsApi } from "../auth/accountsApi";

jest.mock("../auth/accountsApi", () => ({
  ...jest.requireActual("../auth/accountsApi"),
  accountsApi: { me: jest.fn(), createArmy: jest.fn(), updateArmy: jest.fn(), listArmies: jest.fn() },
}));
const api = jest.mocked(accountsApi);
import { saveArmy, type SavedArmy } from "../storage";

const navigation = { navigate: jest.fn(), goBack: jest.fn() };
const boyz = { id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 };
const tyrant = { id: "2", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230 };

async function renderArmy(saved: SavedArmy) {
  await saveArmy(saved);
  await render(
    <Providers>
      <ArmyScreen navigation={navigation as never} route={{ key: "Army", name: "Army" }} />
    </Providers>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  (SecureStore as unknown as { __reset: () => void }).__reset();
});

describe("ArmyScreen", () => {
  it("groups identical units and shows the total against the limit", async () => {
    await renderArmy({ units: [boyz, boyz, tyrant], pointLimit: 1000 });

    expect(await screen.findByLabelText("Boyz, 2 copies")).toBeOnTheScreen();
    expect(screen.getByLabelText("Hive Tyrant, 1 copy")).toBeOnTheScreen();
    expect(screen.getByText("170")).toBeOnTheScreen();
    expect(screen.getByText("2 × 85")).toBeOnTheScreen();
    expect(screen.getByText("3 units")).toBeOnTheScreen();
  });

  it("adds and removes one unit with the stepper", async () => {
    await renderArmy({ units: [boyz], pointLimit: null });
    await screen.findByLabelText("Boyz, 1 copy");

    await fireEvent.press(screen.getByLabelText("Add Boyz to army"));
    expect(screen.getByLabelText("Boyz, 2 copies")).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText("Remove Boyz from army"));
    await fireEvent.press(screen.getByLabelText("Remove Boyz from army"));
    expect(screen.getByText("No units added yet")).toBeOnTheScreen();
  });

  it("checks the army against the rules and explains what to fix", async () => {
    const warboss = { id: "3", name: "Warboss", faction: "Orks", role: "HQ", points: 80 };
    const nobz = { id: "4", name: "Nobz", faction: "Orks", role: "Elite", points: 105 };
    await renderArmy({ units: [boyz, nobz, nobz, nobz, nobz], pointLimit: null });

    expect(await screen.findByLabelText("Army status: 2 issues")).toBeOnTheScreen();
    expect(screen.getByText("Add an HQ unit to lead the army as its Warlord")).toBeOnTheScreen();
    expect(screen.getByText("Nobz: 4 taken, at most 3 allowed")).toBeOnTheScreen();
    expect(screen.getByText("Max 3 per army (Rule of Three)")).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText("Remove Nobz from army"));
    expect(screen.getByLabelText("Army status: 1 issue")).toBeOnTheScreen();
    expect(screen.queryByText("Max 3 per army (Rule of Three)")).not.toBeOnTheScreen();

    await renderArmy({ units: [warboss, boyz], pointLimit: 500 });
    expect(await screen.findByLabelText("Army status: Battle-ready")).toBeOnTheScreen();
  });

  it("shows no army check for an empty army", async () => {
    await renderArmy({ units: [], pointLimit: null });
    expect(await screen.findByText("No units added yet")).toBeOnTheScreen();
    expect(screen.queryByText("Army check")).not.toBeOnTheScreen();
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

describe("ArmyScreen saving", () => {
  const user = { id: "u1", email: "a@example.com", displayName: "Alice", role: "user" as const };

  async function logIn() {
    await SecureStore.setItemAsync("warhammer-army-builder.token", "t1");
    api.me.mockResolvedValue({ user });
  }

  it("asks a logged-out user to log in", async () => {
    await renderArmy({ units: [boyz], pointLimit: null });

    expect(await screen.findByText(/Log in to save this army/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Log in" }));
    expect(navigation.navigate).toHaveBeenCalledWith("Account");
  });

  it("saves a new army with a name, then updates the same army", async () => {
    await logIn();
    api.createArmy.mockResolvedValue({
      id: "a1", name: "Waaagh!", units: [boyz, boyz], pointLimit: 500, totalPoints: 170, shareId: null, updatedAt: "",
    });
    api.updateArmy.mockResolvedValue({
      id: "a1", name: "Waaagh!", units: [boyz, boyz, boyz], pointLimit: 500, totalPoints: 255, shareId: null, updatedAt: "",
    });
    await renderArmy({ units: [boyz, boyz], pointLimit: 500 });

    await fireEvent.press(await screen.findByRole("button", { name: "Save to my armies" }));
    await fireEvent.changeText(screen.getByLabelText("Army name"), "Waaagh!");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));

    expect(api.createArmy).toHaveBeenCalledWith("t1", {
      name: "Waaagh!",
      units: [boyz, boyz],
      pointLimit: 500,
    });
    expect(await screen.findByText("Saved to your armies")).toBeOnTheScreen();
    expect(screen.getByText("Waaagh!")).toBeOnTheScreen(); // the army name replaces the subtitle

    await fireEvent.press(screen.getByLabelText("Add Boyz to army"));
    await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));

    expect(api.updateArmy).toHaveBeenCalledWith("t1", "a1", {
      name: "Waaagh!",
      units: [boyz, boyz, boyz],
      pointLimit: 500,
    });
  });

  it("offers to save as new when the linked army was deleted elsewhere", async () => {
    await logIn();
    api.updateArmy.mockRejectedValue(
      new AxiosError("Not found", "404", undefined, undefined, { status: 404, data: {} } as AxiosResponse),
    );
    await renderArmy({ units: [boyz], pointLimit: null, linked: { id: "gone", name: "Old army" } });

    await fireEvent.press(await screen.findByRole("button", { name: "Save changes" }));

    expect(await screen.findByText(/no longer exists/)).toBeOnTheScreen();
    expect(screen.getByLabelText("Army name").props.value).toBe("Old army");
  });
});
