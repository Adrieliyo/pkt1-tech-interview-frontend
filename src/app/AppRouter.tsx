import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { SessionProvider } from "../context/SessionContext";
import { ProtectedRoute } from "../components/layout/ProtectedRoute";
import { AuthenticatedLayout } from "./layouts/AuthenticatedLayout";
import { LoginPage } from "./routes/LoginPage";
import { HomePage } from "./routes/HomePage";
import ShipmentList from "../components/ShipmentList";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        element: <AuthenticatedLayout />,
        children: [
          {
            path: "",
            element: <HomePage />,
          },
          {
            path: "shipments",
            element: <ShipmentList />,
          },
        ],
      },
    ],
  },
]);

export default function AppRouter() {
  return (
    <SessionProvider>
      <RouterProvider router={router} />
    </SessionProvider>
  );
}
