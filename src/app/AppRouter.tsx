import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { SessionProvider } from "../context/SessionContext";
import { ProtectedRoute } from "./ProtectedRoute";
import { AuthenticatedLayout } from "./layouts/AuthenticatedLayout";
import { LoginPage } from "../features/auth/LoginPage";
import { HomePage } from "../features/home/HomePage";
import ShipmentList from "../features/shipments/ShipmentList";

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
