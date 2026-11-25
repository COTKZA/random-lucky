import { createBrowserRouter, Navigate } from "react-router";
import { AdminGuard } from "@/components/auth/AdminGuard";
import { RootLayout } from "@/components/layout/RootLayout";
import { AdminLoginPage } from "@/pages/AdminLoginPage";
import { DrawPage } from "@/pages/DrawPage";
import { ParticipantsDirectoryPage } from "@/pages/ParticipantsDirectoryPage";
import { ResultsPage } from "@/pages/ResultsPage";
import { SetupPage } from "@/pages/SetupPage";
import { WelcomePage } from "@/pages/WelcomePage";

const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      // Public pages (no PIN required)
      { index: true, Component: WelcomePage },
      { path: "participants", Component: ParticipantsDirectoryPage },
      { path: "admin", Component: AdminLoginPage },

      // PIN-protected admin stage & management routes
      {
        Component: AdminGuard,
        children: [
          { path: "draw", Component: DrawPage },
          { path: "setup", Component: SetupPage },
          { path: "results", Component: ResultsPage },
        ],
      },

      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

export default router;
