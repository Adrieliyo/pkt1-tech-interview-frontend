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

export function canManageShipments(role: Role): boolean {
  return role === "BranchManager";
}
