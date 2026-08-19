export type Role =
  | "BranchManager"
  | "Operator"
  | "Driver"
  | "WarehouseStaff"
  | "SuperAdmin";

// Spanish display labels for the logged-in user's role (e.g. sidebar footer). Deliberately
// separate from EMPLOYEE_ROLE_LABEL (types/employee.ts) — Role is the auth/session role and
// includes SuperAdmin, which EmployeeRole does not.
export const ROLE_LABEL: Record<Role, string> = {
  BranchManager: "Gerente de sucursal",
  Operator: "Operador",
  Driver: "Conductor",
  WarehouseStaff: "Personal de almacén",
  SuperAdmin: "Administrador",
};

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
  { id: "customers", label: "Clientes", href: "/customers" },
  { id: "employees", label: "Empleados", href: "/employees" },
  { id: "orders", label: "Órdenes", href: "/orders" },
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
  // CustomerController has per-action [Authorize], matching BranchController's shape (Operator
  // reads, doesn't write) — see specs/006-customers-module/research.md Decision 1.
  // OrderController's class-level [Authorize] grants BranchManager and Operator alike full
  // access to every action except /convert (canConvertOrders) — see
  // specs/007-orders-module/research.md Decision 1.
  BranchManager: [
    "shipments",
    "branches",
    "employees",
    "vehicles",
    "customers",
    "orders",
  ],
  Operator: ["shipments", "branches", "customers", "orders"],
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
 * Mirrors ShipmentEventController's `POST /api/shipments/{id}/events`
 * `[Authorize(Roles = "BranchManager,Operator,Driver")]` — WarehouseStaff is deliberately excluded:
 * they can view a shipment's event history but never register a new event, that's exclusive to
 * BranchManager/Operator (registering on a driver's behalf) and Driver themselves. SuperAdmin
 * passes via the same role-check bypass as canManageShipments.
 */
export function canRegisterShipmentEvents(role: Role): boolean {
  return (
    role === "BranchManager" || role === "Operator" || role === "Driver" || role === "SuperAdmin"
  );
}

/**
 * Mirrors EmployeeController's class-level `[Authorize(Roles = Roles.BranchManager)]` (backend
 * repo) — only BranchManager and SuperAdmin (via the same role-check bypass as
 * canManageShipments) can query the employee directory. Operator can register a shipment event
 * but cannot look up a driver by name — they must enter an employee ID manually.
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

/**
 * Mirrors CustomerController's per-action `[Authorize]` attributes (backend repo): GET (list and
 * detail) allows BranchManager and Operator (+ SuperAdmin via the same bypass as
 * canManageShipments/canViewBranches). Deliberately NOT reused from canViewBranches — Customers
 * and Branches are independent backend authorization rules on independent controllers that
 * happen to share the same role set today, not the same rule (see
 * specs/006-customers-module/research.md Decision 2).
 */
export function canViewCustomers(role: Role): boolean {
  return (
    role === "BranchManager" || role === "Operator" || role === "SuperAdmin"
  );
}

/**
 * Mirrors CustomerController's POST/PUT/DELETE `[Authorize(Roles = Roles.BranchManager)]` — only
 * BranchManager (+ SuperAdmin bypass) can create, edit, or deactivate/reactivate a customer.
 * Operator has read-only access (canViewCustomers) but not this.
 */
export function canManageCustomers(role: Role): boolean {
  return role === "BranchManager" || role === "SuperAdmin";
}

/**
 * Mirrors OrderController's class-level `[Authorize(Roles = Roles.BranchManager + "," +
 * Roles.Operator)]` (backend repo) — covers create/list/detail-by-id/detail-by-number/update/
 * confirm/cancel alike, with no read/write split (unlike Branches/Customers). Deliberately NOT
 * reused from canViewBranches/canViewCustomers — OrderController is an independent backend
 * authorization surface that happens to share the same role set today, not the same rule (see
 * specs/007-orders-module/research.md Decision 2).
 */
export function canAccessOrders(role: Role): boolean {
  return (
    role === "BranchManager" || role === "Operator" || role === "SuperAdmin"
  );
}

/**
 * Mirrors OrderController's `POST /api/orders/{id}/convert`
 * `[Authorize(Roles = Roles.BranchManager)]` — the one action-level exception layered on top of
 * canAccessOrders's broader class-level grant. Only BranchManager (+ SuperAdmin bypass) can
 * convert a confirmed order into a shipment; Operator has full access to everything else in this
 * module (canAccessOrders) but not this.
 */
export function canConvertOrders(role: Role): boolean {
  return role === "BranchManager" || role === "SuperAdmin";
}
