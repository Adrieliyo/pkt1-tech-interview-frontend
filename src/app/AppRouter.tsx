import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { SessionProvider } from "../context/SessionContext";
import { ProtectedRoute } from "./ProtectedRoute";
import { AuthenticatedLayout } from "./layouts/AuthenticatedLayout";
import { LoginPage } from "../features/auth/LoginPage";
import { HomePage } from "../features/home/HomePage";
import ShipmentList from "../features/shipments/ShipmentList";
import BranchList from "../features/branches/BranchList";
import EmployeeList from "../features/employees/EmployeeList";
import VehicleList from "../features/vehicles/VehicleList";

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
          {
            path: "branches",
            element: <BranchList />,
          },
          {
            path: "employees",
            element: <EmployeeList />,
          },
          {
            path: "vehicles",
            element: <VehicleList />,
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
