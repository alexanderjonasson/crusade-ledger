import React from "react";
import axios, { AxiosError, type AxiosResponse } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { fireEvent, render, screen } from "@testing-library/react-native";
import AdminScreen from "./AdminScreen";
import { Providers } from "../test-utils";
import { accountsApi, type AdminStats, type User } from "../auth/accountsApi";
import type { Unit } from "../types";

jest.mock("../auth/accountsApi", () => ({
  ...jest.requireActual("../auth/accountsApi"),
  accountsApi: {
    me: jest.fn(),
    createUnit: jest.fn(),
    updateUnit: jest.fn(),
    deleteUnit: jest.fn(),
    adminStats: jest.fn(),
  },
}));
const api = jest.mocked(accountsApi);
const getSpy = jest.spyOn(axios, "get");

const admin: User = { id: "u1", email: "admin@example.com", displayName: "Admin", role: "admin" };
const boyz: Unit = { _id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85, keywords: ["Infantry"] };
const tyrant: Unit = { _id: "2", name: "Hive Tyrant", faction: "Tyranids", role: "HQ", points: 230, keywords: [] };

const stats: AdminStats = {
  users: 12,
  newUsersThisWeek: 3,
  armies: 30,
  sharedArmies: 4,
  units: 2,
  factions: 2,
  averageArmyPoints: 870,
  largestArmyPoints: 1995,
  topUnits: [{ name: "Boyz", faction: "Orks", count: 41 }],
  topFactions: [{ name: "Orks", count: 60 }],
};

const navigation = { navigate: jest.fn(), goBack: jest.fn() };

async function renderAdmin(user: User | null = admin) {
  if (user) {
    await SecureStore.setItemAsync("warhammer-army-builder.token", "t1");
    api.me.mockResolvedValue({ user });
  }
  await render(
    <Providers>
      <AdminScreen navigation={navigation as never} route={{ key: "Admin", name: "Admin" }} />
    </Providers>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  (SecureStore as unknown as { __reset: () => void }).__reset();
  getSpy.mockResolvedValue({ data: [boyz, tyrant] });
  api.adminStats.mockResolvedValue(stats);
});

describe("AdminScreen", () => {
  it("is closed to people who are not admins", async () => {
    await renderAdmin({ ...admin, role: "user" });

    expect(await screen.findByText("Admins only")).toBeOnTheScreen();
    expect(getSpy).not.toHaveBeenCalled();
    expect(api.adminStats).not.toHaveBeenCalled();
  });

  it("shows statistics about how the app is used", async () => {
    await renderAdmin();

    expect(await screen.findByLabelText("Users: 12")).toBeOnTheScreen();
    expect(screen.getByText("+3 this week")).toBeOnTheScreen();
    expect(screen.getByLabelText("Saved armies: 30")).toBeOnTheScreen();
    expect(screen.getByLabelText("Shared armies: 4")).toBeOnTheScreen();
    expect(screen.getByLabelText("Average army: 870 pts")).toBeOnTheScreen();
    expect(screen.getByText("Most picked units")).toBeOnTheScreen();
    expect(screen.getByLabelText("picked 41 times")).toBeOnTheScreen();
    expect(api.adminStats).toHaveBeenCalledWith("t1");
  });

  it("still lets the admin manage units if the statistics fail", async () => {
    api.adminStats.mockRejectedValue(new Error("offline"));
    await renderAdmin();

    expect(await screen.findByText("Could not load the statistics")).toBeOnTheScreen();
    expect(screen.getByText("Boyz")).toBeOnTheScreen();
  });

  it("lists and searches the units", async () => {
    await renderAdmin();

    expect(await screen.findByText("Boyz")).toBeOnTheScreen();
    expect(screen.getByText("Orks, Battleline, 85 pts")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Search units"), "tyrant");
    expect(screen.queryByText("Boyz")).not.toBeOnTheScreen();
    expect(screen.getByText("1 of 2 units")).toBeOnTheScreen();
  });

  it("adds a new unit from the form", async () => {
    const lictor: Unit = { _id: "3", name: "Lictor", faction: "Tyranids", role: "Elite", points: 60, keywords: ["Infantry", "Psyker"] };
    api.createUnit.mockResolvedValue(lictor);
    await renderAdmin();
    await screen.findByText("Boyz");

    await fireEvent.press(screen.getByRole("button", { name: "New unit" }));
    await fireEvent.changeText(screen.getByLabelText("Name"), "Lictor");
    await fireEvent.press(screen.getByRole("button", { name: "Tyranids" }));
    await fireEvent.press(screen.getByRole("button", { name: "Elite" }));
    await fireEvent.changeText(screen.getByLabelText("Points"), "60");
    await fireEvent.changeText(screen.getByLabelText("Keywords"), "Infantry, Psyker,");
    await fireEvent.press(screen.getByRole("button", { name: "Save unit" }));

    expect(api.createUnit).toHaveBeenCalledWith("t1", {
      name: "Lictor",
      faction: "Tyranids",
      role: "Elite",
      points: 60,
      keywords: ["Infantry", "Psyker"],
      storeUrl: "",
    });
    expect(await screen.findByText("Added Lictor")).toBeOnTheScreen();
    expect(screen.getByText("Tyranids, Elite, 60 pts")).toBeOnTheScreen();
  });

  it("edits a unit with the form filled in", async () => {
    api.updateUnit.mockResolvedValue({ ...boyz, points: 90 });
    await renderAdmin();
    await screen.findByText("Boyz");

    await fireEvent.press(screen.getByRole("button", { name: "Edit Boyz" }));
    expect(screen.getByLabelText("Points").props.value).toBe("85");
    expect(screen.getByLabelText("Keywords").props.value).toBe("Infantry");

    await fireEvent.changeText(screen.getByLabelText("Points"), "90");
    await fireEvent.press(screen.getByRole("button", { name: "Save unit" }));

    expect(api.updateUnit).toHaveBeenCalledWith("t1", "1", expect.objectContaining({ points: 90 }));
    expect(await screen.findByText("Orks, Battleline, 90 pts")).toBeOnTheScreen();
  });

  it("shows the API's explanation when saving fails", async () => {
    api.createUnit.mockRejectedValue(
      new AxiosError("Bad request", "400", undefined, undefined, {
        status: 400,
        data: { error: "Invalid request", details: [{ field: "role", message: "Choose a role" }] },
      } as AxiosResponse),
    );
    await renderAdmin();
    await screen.findByText("Boyz");

    await fireEvent.press(screen.getByRole("button", { name: "New unit" }));
    await fireEvent.press(screen.getByRole("button", { name: "Save unit" }));

    expect(await screen.findByText("Choose a role")).toBeOnTheScreen();
    // The form stays open so the admin can fix it
    expect(screen.getByLabelText("Name")).toBeOnTheScreen();
  });

  it("asks for confirmation before deleting a unit", async () => {
    api.deleteUnit.mockResolvedValue(undefined);
    await renderAdmin();
    await screen.findByText("Boyz");

    await fireEvent.press(screen.getByRole("button", { name: "Delete Boyz" }));
    expect(api.deleteUnit).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Confirm delete Boyz" }));
    expect(api.deleteUnit).toHaveBeenCalledWith("t1", "1");
    expect(await screen.findByText("Deleted Boyz")).toBeOnTheScreen();
    expect(screen.queryByText("Orks, Battleline, 85 pts")).not.toBeOnTheScreen();
  });
});
