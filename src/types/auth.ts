export type Role =
  | "BranchManager"
  | "Operator"
  | "Driver"
  | "WarehouseStaff"
  | "SuperAdmin";

export interface UserSessionDto {
  userId: string;
  email: string;
  employeeId: number | null;
  fullName: string | null;
  role: Role;
  branchId: number | null;
}

export interface LoginDto {
  email: string;
  password: string;
}

export type ModuleId =
  | "shipments"
  | "branches"
  | "customers"
  | "employees"
  | "orders"
  | "vehicles";

export interface SidebarModule {
  id: ModuleId;
  label: string;
  href: string | null;
}

export const SIDEBAR_MODULES: SidebarModule[] = [
  { id: "shipments", label: "Envíos", href: "/shipments" },
  { id: "branches", label: "Sucursales", href: null },
  { id: "customers", label: "Clientes", href: null },
  { id: "employees", label: "Empleados", href: null },
  { id: "orders", label: "Órdenes", href: null },
  { id: "vehicles", label: "Vehículos", href: null },
];

export const SIDEBAR_MODULES_BY_ROLE: Record<Role, ModuleId[]> = {
  SuperAdmin: [
    "shipments",
    "branches",
    "customers",
    "employees",
    "orders",
    "vehicles",
  ],
  BranchManager: ["shipments"],
  Operator: ["shipments"],
  WarehouseStaff: ["shipments"],
  Driver: [],
};

/**
 * Mirrors the backend's actual authorization behavior for
 * PATCH /api/shipment/{trackingNumber}/status: `[Authorize(Roles = "BranchManager")]`, but
 * SuperAdmin bypasses every role check via the backend's custom SuperAdminAuthorizationHandler
 * (Program.cs) — so SuperAdmin can manage shipment status too, not just BranchManager.
 */
export function canManageShipments(role: Role): boolean {
  return role === "BranchManager" || role === "SuperAdmin";
}

/**
 * Mirrors EmployeeController's class-level `[Authorize(Roles = Roles.BranchManager)]` (backend
 * repo) — only BranchManager and SuperAdmin (via the same role-check bypass as
 * canManageShipments) can query the employee directory. Operator/WarehouseStaff can register a
 * shipment event but cannot look up a driver by name — they must enter an employee ID manually.
 */
export function canViewEmployees(role: Role): boolean {
  return role === "BranchManager" || role === "SuperAdmin";
}
