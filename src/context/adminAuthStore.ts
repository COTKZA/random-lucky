import { createContext, useContext } from "react";
import type { PinVerifyResult } from "@/lib/adminAuth";

export interface AdminAuthContextValue {
  isAdmin: boolean;
  loginWithPin: (pin: string) => Promise<PinVerifyResult>;
  logoutAdmin: () => void;
}

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(
  null,
);

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return ctx;
}
