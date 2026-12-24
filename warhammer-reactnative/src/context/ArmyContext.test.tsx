import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { ArmyProvider, useArmy } from "./ArmyContext";
import { saveArmy } from "../storage";

const boyz = { id: "1", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 };
const warboss = { id: "2", name: "Warboss", faction: "Orks", role: "HQ", points: 80 };

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ArmyProvider>{children}</ArmyProvider>
);

async function renderArmy() {
  const hook = await renderHook(() => useArmy(), { wrapper });
  await waitFor(() => expect(hook.result.current.loaded).toBe(true));
  return hook;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("ArmyContext", () => {
  it("adds and removes units and keeps the total up to date", async () => {
    const { result } = await renderArmy();

    await act(() => {
      result.current.addUnit(boyz);
      result.current.addUnit(boyz);
      result.current.addUnit(warboss);
    });
    expect(result.current.totalPoints).toBe(250);

    await act(() => result.current.removeUnit(boyz.id));
    expect(result.current.armyUnits).toEqual([boyz, warboss]);
    expect(result.current.totalPoints).toBe(165);

    await act(() => result.current.clearArmy());
    expect(result.current.armyUnits).toEqual([]);
  });

  it("restores the saved army and point limit when the app starts", async () => {
    await saveArmy({ units: [warboss], pointLimit: 500 });

    const { result } = await renderArmy();

    expect(result.current.armyUnits).toEqual([warboss]);
    expect(result.current.pointLimit).toBe(500);
  });

  it("saves changes so they survive a restart", async () => {
    const first = await renderArmy();
    await act(() => {
      first.result.current.addUnit(boyz);
      first.result.current.setPointLimit(2000);
    });
    await waitFor(async () => {
      const raw = await AsyncStorage.getItem("warhammer-army-builder/army");
      expect(JSON.parse(raw ?? "{}").units).toHaveLength(1);
    });
    await first.unmount();

    const second = await renderArmy();
    expect(second.result.current.armyUnits).toEqual([boyz]);
    expect(second.result.current.pointLimit).toBe(2000);
  });

  it("knows when the army has changes that aren't in the account", async () => {
    const { result } = await renderArmy();
    expect(result.current.hasUnsavedArmy).toBe(false);

    await act(() => result.current.addUnit(boyz));
    expect(result.current.hasUnsavedArmy).toBe(true);

    await act(() => result.current.setLinkedArmy({ id: "a1", name: "Waaagh!" })); // saved
    expect(result.current.hasUnsavedArmy).toBe(false);

    await act(() => result.current.setPointLimit(500));
    expect(result.current.hasUnsavedArmy).toBe(true);

    await act(() => result.current.openArmy({ id: "a2", name: "Green Tide", units: [boyz], pointLimit: null }));
    expect(result.current.hasUnsavedArmy).toBe(false);

    await act(() => result.current.setLinkedArmy(null)); // the saved copy was deleted
    expect(result.current.hasUnsavedArmy).toBe(true);
  });

  it("throws a clear error when used outside the provider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useArmy())).rejects.toThrow(
      "useArmy must be used inside ArmyProvider",
    );
  });
});
