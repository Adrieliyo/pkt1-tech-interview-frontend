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

// Mirrors ShipmentTracker.Core/DTOs/Auth/CreateUserDto.cs — the employee's email and role are
// derived server-side from the Employee record, not sent here.
export interface CreateUserDto {
  employeeId: number;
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
  { id: "employees", label: "Empleados", href: "/employees" },
  { id: "orders", label: "Órdenes", href: null },
  { id: "vehicles", label: "Vehículos", href: "/vehicles" },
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
  // EmployeeController restricts every action (including read) to BranchManager — Operator gets
  // no access at all, unlike Branches — see specs/004-employees-module/research.md Decision 1.
  // VehicleController has the same restriction — see specs/005-vehicles-module/research.md
  // Decision 2.
  BranchManager: ["shipments", "branches", "employees", "vehicles"],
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

/**
 * Mirrors UsersController's `POST /api/users` `[Authorize(Roles = Roles.SuperAdmin)]` (backend
 * repo). Unlike every other permission helper in this file, this is NOT extended to
 * `BranchManager` — the backend's own comment on that endpoint notes it deliberately does not
 * rely on the SuperAdmin bypass handler and explicitly rejects `BranchManager` too, so only the
 * literal `SuperAdmin` role can create a login account for an employee.
 */
export function canCreateUserAccounts(role: Role): boolean {
  return role === "SuperAdmin";
}

/**
 * Mirrors VehicleController's class-level `[Authorize(Roles = Roles.BranchManager)]` (backend
 * repo) — only BranchManager and SuperAdmin (via the same role-check bypass as
 * canManageShipments/canViewEmployees) can access this module at all. Operator has no access,
 * not even read — same pattern as canViewEmployees, unlike Branches. Read and write share the
 * exact same role set here, so this single helper gates every capability of the module (see
 * specs/005-vehicles-module/research.md Decision 3).
 */
export function canViewVehicles(role: Role): boolean {
  return role === "BranchManager" || role === "SuperAdmin";
}
