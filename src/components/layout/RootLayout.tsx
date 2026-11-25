import { AppShell } from "@/components/layout/AppShell";
import { AdminAuthProvider } from "@/context/AdminAuthContext";
import { LotteryProvider } from "@/context/LotteryContext";

export function RootLayout() {
  return (
    <AdminAuthProvider>
      <LotteryProvider>
        <AppShell />
      </LotteryProvider>
    </AdminAuthProvider>
  );
}
