import React from "react";
import { AuthProvider } from "./auth/AuthContext";
import { ArmyProvider } from "./context/ArmyContext";

// The same providers the app wraps every screen in
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ArmyProvider>{children}</ArmyProvider>
    </AuthProvider>
  );
}
