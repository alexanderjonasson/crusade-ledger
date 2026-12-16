import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { accountsApi, isUnauthorized, type DemoAccount, type User } from "./accountsApi";
import { clearToken, getToken, setToken } from "./tokenStorage";

type AuthContextValue = {
  user: User | null;
  token: string | null;
  // True while a saved login is being restored at start-up
  restoring: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  loginAsDemo: (account?: DemoAccount) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  // Deletes the account for good, then logs out
  deleteAccount: (password: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(true);

  // Restore the login from the last visit, if the token is still valid
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await getToken();
      if (saved) {
        try {
          const { user: me } = await accountsApi.me(saved);
          if (!cancelled) {
            setTokenState(saved);
            setUser(me);
          }
        } catch (err) {
          // An expired token is thrown away; a network error keeps it for next time
          if (isUnauthorized(err)) await clearToken();
        }
      }
      if (!cancelled) setRestoring(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async ({ token: newToken, user: newUser }: { token: string; user: User }) => {
    await setToken(newToken);
    setTokenState(newToken);
    setUser(newUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => signIn(await accountsApi.login({ email, password })),
    [signIn],
  );

  const register = useCallback(
    async (email: string, password: string, displayName: string) =>
      signIn(await accountsApi.register({ email, password, displayName })),
    [signIn],
  );

  const loginAsDemo = useCallback(
    async (account: DemoAccount = "user") => signIn(await accountsApi.demo(account)),
    [signIn],
  );

  const logout = useCallback(async () => {
    await clearToken();
    setTokenState(null);
    setUser(null);
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!token) throw new Error("Not logged in");
      const { token: newToken } = await accountsApi.changePassword(token, { currentPassword, newPassword });
      await setToken(newToken);
      setTokenState(newToken);
    },
    [token],
  );

  const deleteAccount = useCallback(
    async (password: string) => {
      if (!token) throw new Error("Not logged in");
      await accountsApi.deleteAccount(token, password);
      await logout();
    },
    [token, logout],
  );

  const value = useMemo(
    () => ({ user, token, restoring, login, register, loginAsDemo, logout, changePassword, deleteAccount }),
    [user, token, restoring, login, register, loginAsDemo, logout, changePassword, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
