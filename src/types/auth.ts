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
  { id: "branches", label: "Sucursales", href: "/branches" },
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
  // BranchController allows BranchManager + Operator to read Branches (GetBranches/GetBranchById)
  // — see specs/003-branches-module/research.md Decision 1.
  BranchManager: ["shipments", "branches"],
  Operator: ["shipments", "branches"],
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

/**
 * Mirrors BranchController's per-action `[Authorize]` attributes (backend repo): GET (list and
 * detail) allows BranchManager and Operator (+ SuperAdmin via the same bypass as
 * canManageShipments/canViewEmployees).
 */
export function canViewBranches(role: Role): boolean {
  return (
    role === "BranchManager" || role === "Operator" || role === "SuperAdmin"
  );
}

/**
 * Mirrors BranchController's POST/PUT/DELETE `[Authorize(Roles = Roles.BranchManager)]` — only
 * BranchManager (+ SuperAdmin bypass) can create, edit, or deactivate/reactivate a branch.
 * Operator has read-only access (canViewBranches) but not this.
 */
export function canManageBranches(role: Role): boolean {
  return role === "BranchManager" || role === "SuperAdmin";
}
