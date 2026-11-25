import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  AdminAuthContext,
  type AdminAuthContextValue,
} from "@/context/adminAuthStore";
import {
  clearAdminSession,
  hasStoredAdminSession,
  validateStoredAdminSession,
  verifyAndUnlockAdmin,
} from "@/lib/adminAuth";

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState<boolean>(() =>
    hasStoredAdminSession(),
  );

  // Re-validate stored session token asynchronously on mount against current PIN
  useEffect(() => {
    let active = true;
    void validateStoredAdminSession().then((valid) => {
      if (active) {
        setIsAdmin(valid);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const loginWithPin = useCallback(async (pin: string) => {
    const result = await verifyAndUnlockAdmin(pin);
    if (result.ok) {
      setIsAdmin(true);
    }
    return result;
  }, []);

  const logoutAdmin = useCallback(() => {
    clearAdminSession();
    setIsAdmin(false);
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({ isAdmin, loginWithPin, logoutAdmin }),
    [isAdmin, loginWithPin, logoutAdmin],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}
