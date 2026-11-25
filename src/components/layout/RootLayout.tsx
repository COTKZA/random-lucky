import { AppShell } from "@/components/layout/AppShell";
import { LotteryProvider } from "@/context/LotteryContext";

export function RootLayout() {
  return (
    <LotteryProvider>
      <AppShell />
    </LotteryProvider>
  );
}
