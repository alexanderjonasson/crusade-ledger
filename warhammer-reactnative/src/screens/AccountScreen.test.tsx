import React from "react";
import { AxiosError, type AxiosResponse } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as Clipboard from "expo-clipboard";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import AccountScreen from "./AccountScreen";
import { Providers } from "../test-utils";
import { accountsApi, type SavedArmyRecord, type User } from "../auth/accountsApi";
import { loadArmy, saveArmy } from "../storage";

jest.mock("../auth/accountsApi", () => ({
  ...jest.requireActual("../auth/accountsApi"),
  accountsApi: {
    register: jest.fn(),
    login: jest.fn(),
    demo: jest.fn(),
    me: jest.fn(),
    listArmies: jest.fn(),
    createArmy: jest.fn(),
    updateArmy: jest.fn(),
    deleteArmy: jest.fn(),
    shareArmy: jest.fn(),
    unshareArmy: jest.fn(),
    changePassword: jest.fn(),
    deleteAccount: jest.fn(),
  },
}));
const api = jest.mocked(accountsApi);

const alice: User = { id: "u1", email: "alice@example.com", displayName: "Alice", role: "user" };
const waaagh: SavedArmyRecord = {
  id: "a1",
  name: "Waaagh!",
  pointLimit: 500,
  totalPoints: 170,
  shareId: null,
  updatedAt: "2026-12-01T10:00:00.000Z",
  units: [
    { id: "b", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 },
    { id: "b", name: "Boyz", faction: "Orks", role: "Battleline", points: 85 },
  ],
};

function apiError(status: number, data: unknown) {
  return new AxiosError("Request failed", String(status), undefined, undefined, {
    status,
    data,
  } as AxiosResponse);
}

const navigation = { navigate: jest.fn(), goBack: jest.fn(), addListener: jest.fn(() => jest.fn()) };

async function renderAccount() {
  await render(
    <Providers>
      <AccountScreen navigation={navigation as never} route={{ key: "Account", name: "Account" }} />
    </Providers>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  (SecureStore as unknown as { __reset: () => void }).__reset();
  api.listArmies.mockResolvedValue([waaagh]);
});

describe("AccountScreen when logged out", () => {
  it("logs in and shows the user's armies", async () => {
    api.login.mockResolvedValue({ token: "t1", user: alice });
    await renderAccount();

    await fireEvent.changeText(screen.getByLabelText("Email"), "alice@example.com");
    await fireEvent.changeText(screen.getByLabelText("Password"), "secret password");
    await fireEvent.press(screen.getByRole("button", { name: "Log in" }));

    expect(api.login).toHaveBeenCalledWith({ email: "alice@example.com", password: "secret password" });
    expect(await screen.findByText("My Armies")).toBeOnTheScreen();
    expect(await screen.findByText("Waaagh!")).toBeOnTheScreen();
    expect(api.listArmies).toHaveBeenCalledWith("t1");
    // The token is kept so the login survives a restart
    expect(await SecureStore.getItemAsync("warhammer-army-builder.token")).toBe("t1");
  });

  it("shows the server's message when the login fails", async () => {
    api.login.mockRejectedValue(apiError(401, { error: "Wrong email or password" }));
    await renderAccount();

    await fireEvent.press(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Wrong email or password")).toBeOnTheScreen();
  });

  it("creates an account and shows the first invalid field", async () => {
    api.register.mockRejectedValueOnce(
      apiError(400, { error: "Invalid request", details: [{ field: "password", message: "Use at least 8 characters" }] }),
    );
    api.register.mockResolvedValueOnce({ token: "t2", user: alice });
    await renderAccount();

    await fireEvent.press(screen.getByRole("tab", { name: "Create account" }));
    await fireEvent.changeText(screen.getByLabelText("Display name"), "Alice");
    await fireEvent.changeText(screen.getByLabelText("Email"), "alice@example.com");
    await fireEvent.changeText(screen.getByLabelText("Password"), "short");
    await fireEvent.press(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Use at least 8 characters")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Password"), "long enough now");
    await fireEvent.press(screen.getByRole("button", { name: "Create account" }));

    expect(api.register).toHaveBeenLastCalledWith({
      email: "alice@example.com",
      password: "long enough now",
      displayName: "Alice",
    });
    expect(await screen.findByText("My Armies")).toBeOnTheScreen();
  });

  it("logs into the demo user with one press", async () => {
    api.demo.mockResolvedValue({ token: "demo", user: { ...alice, displayName: "Demo Commander" } });
    await renderAccount();

    await fireEvent.press(screen.getByRole("button", { name: "Try as demo user" }));

    expect(api.demo).toHaveBeenCalledWith("user");
    expect(await screen.findByText("Demo Commander")).toBeOnTheScreen();
  });

  it("logs into the demo admin with one press", async () => {
    api.demo.mockResolvedValue({ token: "demo", user: { ...alice, displayName: "Demo Admin", role: "admin" } });
    await renderAccount();

    await fireEvent.press(screen.getByRole("button", { name: "Try as demo admin" }));

    expect(api.demo).toHaveBeenCalledWith("admin");
    expect(await screen.findByText("Demo Admin")).toBeOnTheScreen();
  });
});

describe("AccountScreen when logged in", () => {
  async function renderLoggedIn() {
    await SecureStore.setItemAsync("warhammer-army-builder.token", "t1");
    api.me.mockResolvedValue({ user: alice });
    await renderAccount();
    await screen.findByText("Waaagh!");
  }

  it("restores the saved login and lists the armies with their points", async () => {
    await renderLoggedIn();

    expect(api.me).toHaveBeenCalledWith("t1");
    expect(screen.getByText("170 / 500 pts, 2 units")).toBeOnTheScreen();
  });

  it("opens an army in the army builder", async () => {
    await renderLoggedIn();

    await fireEvent.press(screen.getByRole("button", { name: "Open Waaagh!" }));

    expect(navigation.navigate).toHaveBeenCalledWith("Army");
    await waitFor(async () => {
      const saved = await loadArmy();
      expect(saved.units).toHaveLength(2);
      expect(saved.linked).toEqual({ id: "a1", name: "Waaagh!" });
    });
  });

  it("asks before replacing an army that isn't saved", async () => {
    await saveArmy({ units: [waaagh.units[0]], pointLimit: null, unsaved: true });
    await renderLoggedIn();

    await fireEvent.press(screen.getByRole("button", { name: "Open Waaagh!" }));
    expect(navigation.navigate).not.toHaveBeenCalled();
    expect((await loadArmy()).units).toHaveLength(1);

    await fireEvent.press(screen.getByRole("button", { name: "Replace your unsaved army with Waaagh!" }));
    expect(navigation.navigate).toHaveBeenCalledWith("Army");
    await waitFor(async () => expect((await loadArmy()).units).toHaveLength(2));
  });

  it("asks for confirmation before deleting an army", async () => {
    api.deleteArmy.mockResolvedValue(undefined);
    await renderLoggedIn();

    await fireEvent.press(screen.getByRole("button", { name: "Delete Waaagh!" }));
    expect(api.deleteArmy).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Confirm delete Waaagh!" }));
    expect(api.deleteArmy).toHaveBeenCalledWith("t1", "a1");
    expect(await screen.findByText("No saved armies yet")).toBeOnTheScreen();
  });

  it("logs out", async () => {
    await renderLoggedIn();

    await fireEvent.press(screen.getByRole("button", { name: "Log out" }));

    expect(await screen.findByText("Welcome back")).toBeOnTheScreen();
    expect(await SecureStore.getItemAsync("warhammer-army-builder.token")).toBeNull();
  });

  it("forgets an expired login", async () => {
    await SecureStore.setItemAsync("warhammer-army-builder.token", "old");
    api.me.mockRejectedValue(apiError(401, { error: "Please log in" }));
    await renderAccount();

    expect(await screen.findByText("Welcome back")).toBeOnTheScreen();
    await waitFor(async () =>
      expect(await SecureStore.getItemAsync("warhammer-army-builder.token")).toBeNull(),
    );
  });
});

describe("AccountScreen sharing", () => {
  async function renderLoggedIn() {
    await SecureStore.setItemAsync("warhammer-army-builder.token", "t1");
    api.me.mockResolvedValue({ user: alice });
    await renderAccount();
    await screen.findByText("Waaagh!");
  }

  it("creates a share link and copies it", async () => {
    api.shareArmy.mockResolvedValue({ shareId: "abc123def456ghi7" });
    const setString = jest.spyOn(Clipboard, "setStringAsync").mockResolvedValue(true);
    await renderLoggedIn();

    await fireEvent.press(screen.getByRole("button", { name: "Share Waaagh!" }));

    expect(api.shareArmy).toHaveBeenCalledWith("t1", "a1");
    expect(setString).toHaveBeenCalledWith(
      "https://crusade-ledger.vercel.app/shared/abc123def456ghi7",
    );
    expect(await screen.findByText("Link copied!")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Stop sharing Waaagh!" })).toBeOnTheScreen();
  });

  it("stops sharing an army that has a link", async () => {
    api.listArmies.mockResolvedValue([{ ...waaagh, shareId: "abc123def456ghi7" }]);
    api.unshareArmy.mockResolvedValue(undefined);
    await renderLoggedIn();

    await fireEvent.press(screen.getByRole("button", { name: "Stop sharing Waaagh!" }));

    expect(api.unshareArmy).toHaveBeenCalledWith("t1", "a1");
    expect(await screen.findByRole("button", { name: "Share Waaagh!" })).toBeOnTheScreen();
  });
});

describe("Account settings", () => {
  async function openSettings(user: User = alice) {
    await SecureStore.setItemAsync("warhammer-army-builder.token", "t1");
    api.me.mockResolvedValue({ user });
    await render(
      <Providers>
        <AccountScreen navigation={navigation as never} route={{ key: "Account", name: "Account" }} />
      </Providers>,
    );
    await screen.findByText("Waaagh!");
    await fireEvent.press(screen.getByRole("button", { name: "Account settings" }));
  }

  it("changes the password and keeps the login with the new token", async () => {
    api.changePassword.mockResolvedValue({ token: "t2" });
    await openSettings();

    await fireEvent.changeText(screen.getByLabelText("Current password"), "old password");
    await fireEvent.changeText(screen.getByLabelText("New password"), "a new password");
    await fireEvent.press(screen.getByRole("button", { name: "Change password" }));

    expect(api.changePassword).toHaveBeenCalledWith("t1", {
      currentPassword: "old password",
      newPassword: "a new password",
    });
    expect(await screen.findByText("Password changed")).toBeOnTheScreen();
    // The server ended the old login, so the new token must replace it
    expect(await SecureStore.getItemAsync("warhammer-army-builder.token")).toBe("t2");
  });

  it("asks twice and for the password before deleting the account, then logs out", async () => {
    api.deleteAccount.mockResolvedValue(undefined);
    await openSettings();

    expect(screen.getByText(/Deletes your account and 1 saved army/)).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText("Password to confirm"), "my password");
    await fireEvent.press(screen.getByRole("button", { name: "Delete my account" }));
    expect(api.deleteAccount).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Yes, delete my account" }));
    expect(api.deleteAccount).toHaveBeenCalledWith("t1", "my password");
    // Back to the login form
    expect(await screen.findByText("Welcome back")).toBeOnTheScreen();
    expect(await SecureStore.getItemAsync("warhammer-army-builder.token")).toBeNull();
  });

  it("shows the API error and stays logged in when the password is wrong", async () => {
    api.deleteAccount.mockRejectedValue(
      new AxiosError("Bad request", "400", undefined, undefined, {
        status: 400,
        data: { error: "Wrong password" },
      } as AxiosResponse),
    );
    await openSettings();

    await fireEvent.changeText(screen.getByLabelText("Password to confirm"), "wrong");
    await fireEvent.press(screen.getByRole("button", { name: "Delete my account" }));
    await fireEvent.press(screen.getByRole("button", { name: "Yes, delete my account" }));

    expect(await screen.findByText("Wrong password")).toBeOnTheScreen();
    expect(screen.getByText("Waaagh!")).toBeOnTheScreen();
  });

  it("explains that the demo account cannot be changed", async () => {
    await openSettings({ ...alice, isDemo: true });

    expect(screen.getByText(/shared demo account/)).toBeOnTheScreen();
    expect(screen.queryByLabelText("Current password")).not.toBeOnTheScreen();
  });
});
