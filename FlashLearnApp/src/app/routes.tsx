import { createBrowserRouter, Navigate, useLocation } from "react-router";
import { Root } from "./components/Root";
import { Home } from "./components/Home";
import { Leaderboard } from "./components/Leaderboard";
import { Create } from "./components/Create";
import { Browse } from "./components/Browse";
import { Statistics } from "./components/Statistics";
import { Settings } from "./components/Settings";
import { NotFound } from "./components/NotFound";

function LegacySharedRedirect() {
  const location = useLocation();
  return <Navigate to={`/browse${location.search}`} replace />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: Home },
      { path: "my-sets", element: <Navigate to="/" replace /> },
      { path: "create", Component: Create },
      { path: "browse", Component: Browse },
      { path: "statistics", Component: Statistics },
      { path: "shared", Component: LegacySharedRedirect },
      { path: "leaderboard", Component: Leaderboard },
      { path: "settings", Component: Settings },
      { path: "*", Component: NotFound },
    ],
  },
]);
