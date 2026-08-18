// Mirrors ShipmentTracker.Core/Enums/EmployeeRole.cs — persisted/serialized as string
// (EmployeeDto.Role has JsonStringEnumConverter).
export type EmployeeRole = "Operator" | "Driver" | "WarehouseStaff" | "BranchManager";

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
}
