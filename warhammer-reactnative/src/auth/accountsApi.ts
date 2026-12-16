import axios from "axios";
import { API_URL } from "../config";
import type { ArmyUnit, Unit } from "../types";
import type { PointLimit } from "../logic/army";

export type User = {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
  // The shared demo accounts cannot change their password or be deleted
  isDemo?: boolean;
};

export type SavedArmyRecord = {
  id: string;
  name: string;
  units: ArmyUnit[];
  pointLimit: PointLimit;
  totalPoints: number;
  // Set when the army has a public share link
  shareId: string | null;
  updatedAt: string;
};

// What anyone with a share link sees
export type SharedArmyRecord = {
  name: string;
  ownerName: string;
  units: ArmyUnit[];
  pointLimit: PointLimit;
  totalPoints: number;
  updatedAt: string;
};

export type ArmyInput = {
  name: string;
  units: ArmyUnit[];
  pointLimit: PointLimit;
};

type AuthResponse = { token: string; user: User };

// A unit as an admin creates or edits it
export type UnitInput = {
  name: string;
  faction: string;
  role: string;
  points: number;
  keywords: string[];
  storeUrl?: string;
};

async function call<T>(
  method: "get" | "post" | "put" | "delete",
  path: string,
  { token, data }: { token?: string; data?: unknown } = {},
): Promise<T> {
  const res = await axios.request<T>({
    method,
    url: `${API_URL}${path}`,
    data,
    timeout: 30000,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return res.data;
}

export type DemoAccount = "user" | "admin";

// Totals for the admin page; counts and unit names only, nothing about users
export type AdminStats = {
  users: number;
  newUsersThisWeek: number;
  armies: number;
  sharedArmies: number;
  units: number;
  factions: number;
  averageArmyPoints: number;
  largestArmyPoints: number;
  topUnits: { name: string; faction: string; count: number }[];
  topFactions: { name: string; count: number }[];
};

export const accountsApi = {
  register: (data: { email: string; password: string; displayName: string }) =>
    call<AuthResponse>("post", "/api/auth/register", { data }),
  login: (data: { email: string; password: string }) =>
    call<AuthResponse>("post", "/api/auth/login", { data }),
  demo: (account: DemoAccount = "user") => call<AuthResponse>("post", "/api/auth/demo", { data: { account } }),
  me: (token: string) => call<{ user: User }>("get", "/api/auth/me", { token }),
  // The server ends every older login, so the reply carries a new token
  changePassword: (token: string, data: { currentPassword: string; newPassword: string }) =>
    call<{ token: string }>("put", "/api/auth/password", { token, data }),
  deleteAccount: (token: string, password: string) =>
    call<void>("delete", "/api/auth/me", { token, data: { password } }),

  listArmies: (token: string) => call<SavedArmyRecord[]>("get", "/api/armies", { token }),
  createArmy: (token: string, data: ArmyInput) =>
    call<SavedArmyRecord>("post", "/api/armies", { token, data }),
  updateArmy: (token: string, id: string, data: ArmyInput) =>
    call<SavedArmyRecord>("put", `/api/armies/${id}`, { token, data }),
  deleteArmy: (token: string, id: string) => call<void>("delete", `/api/armies/${id}`, { token }),

  shareArmy: (token: string, id: string) =>
    call<{ shareId: string }>("post", `/api/armies/${id}/share`, { token }),
  unshareArmy: (token: string, id: string) =>
    call<void>("delete", `/api/armies/${id}/share`, { token }),
  // Admins only
  createUnit: (token: string, data: UnitInput) => call<Unit>("post", "/api/units", { token, data }),
  updateUnit: (token: string, id: string, data: UnitInput) =>
    call<Unit>("put", `/api/units/${id}`, { token, data }),
  deleteUnit: (token: string, id: string) => call<void>("delete", `/api/units/${id}`, { token }),
  adminStats: (token: string) => call<AdminStats>("get", "/api/admin/stats", { token }),

  getSharedArmy: (shareId: string) =>
    call<SharedArmyRecord>("get", `/api/shared/${encodeURIComponent(shareId)}`),
};

// A readable message from an API error, e.g. "Wrong email or password"
// or the first invalid field from a 400 response.
export function errorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as { error?: string; details?: { message: string }[] } | undefined;
    if (body?.details?.length) return body.details[0].message;
    if (body?.error) return body.error;
    if (!err.response) return "Could not reach the server. Check your connection.";
  }
  return fallback;
}

export function isUnauthorized(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 401;
}
