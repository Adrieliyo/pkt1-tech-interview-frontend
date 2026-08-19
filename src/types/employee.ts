// Mirrors ShipmentTracker.Core/Enums/EmployeeRole.cs — persisted/serialized as string
// (EmployeeDto.Role has JsonStringEnumConverter).
export type EmployeeRole = "Operator" | "Driver" | "WarehouseStaff" | "BranchManager";

export const EMPLOYEE_ROLE_LABEL: Record<EmployeeRole, string> = {
  Operator: "Operador",
  Driver: "Conductor",
  WarehouseStaff: "Personal de almacén",
  BranchManager: "Gerente de sucursal",
};

export const EMPLOYEE_ROLE_OPTIONS: Array<{ value: EmployeeRole; label: string }> = [
  { value: "Operator", label: EMPLOYEE_ROLE_LABEL.Operator },
  { value: "Driver", label: EMPLOYEE_ROLE_LABEL.Driver },
  { value: "WarehouseStaff", label: EMPLOYEE_ROLE_LABEL.WarehouseStaff },
  { value: "BranchManager", label: EMPLOYEE_ROLE_LABEL.BranchManager },
];

// Mirrors ShipmentTracker.Core/DTOs/Employees/EmployeeDto.cs
export interface EmployeeDto {
  id: number;
  branchId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: EmployeeRole;
  employeeNumber: string;
  hireDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  /** Whether this employee already has a linked login account (ApplicationUser). */
  hasAccount: boolean;
}

// Mirrors ShipmentTracker.Core/DTOs/Employees/CreateEmployeeDto.cs
export interface CreateEmployeeDto {
  branchId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: EmployeeRole | null;
  employeeNumber: string;
  hireDate: string;
}

// Mirrors ShipmentTracker.Core/DTOs/Employees/UpdateEmployeeDto.cs
export interface UpdateEmployeeDto {
  branchId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: EmployeeRole | null;
  employeeNumber: string;
  hireDate: string;
  isActive: boolean;
}

/** Maps a fetched employee to a ready-to-submit UpdateEmployeeDto (used by edit and by the
 * one-click reactivate action — see research.md Decision 6). */
export function toUpdateEmployeeDto(employee: EmployeeDto): UpdateEmployeeDto {
  return {
    branchId: employee.branchId,
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: employee.phone,
    role: employee.role,
    employeeNumber: employee.employeeNumber,
    hireDate: employee.hireDate,
    isActive: employee.isActive,
  };
}
