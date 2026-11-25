import { createBrowserRouter, Navigate } from "react-router";
import { RootLayout } from "@/components/layout/RootLayout";
import { DrawPage } from "@/pages/DrawPage";
import { ResultsPage } from "@/pages/ResultsPage";
import { SetupPage } from "@/pages/SetupPage";
import { WelcomePage } from "@/pages/WelcomePage";

const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: WelcomePage },
      { path: "setup", Component: SetupPage },
      { path: "draw", Component: DrawPage },
      { path: "results", Component: ResultsPage },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

export default router;
