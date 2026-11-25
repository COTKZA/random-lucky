import { MotionConfig } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { AdminAuthProvider } from "@/context/AdminAuthContext";
import { LotteryProvider } from "@/context/LotteryContext";

export function RootLayout() {
  return (
    <MotionConfig reducedMotion="user">
      <AdminAuthProvider>
        <LotteryProvider>
          <AppShell />
        </LotteryProvider>
      </AdminAuthProvider>
    </MotionConfig>
  );
}
