import type { EmployeeDto } from "../types/employee";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

// EmployeeController is [Authorize(Roles = Roles.BranchManager)] at the class level (backend
// repo) — only BranchManager (and SuperAdmin, via the backend's role-check bypass) can call
// this. Callers must check canViewEmployees(role) before using this service and fall back to
// manual entry otherwise; a 403 here is expected for any other role, not a bug.
const API_BASE_URL = `${API_ROOT}/employees`;

export { ApiError };

export const getDrivers = async (
  branchId?: number | null,
): Promise<EmployeeDto[]> => {
  const params = new URLSearchParams();
  params.set("role", "Driver");
  params.set("pageSize", "50");
  if (branchId != null) params.set("branchId", String(branchId));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
    credentials: "include",
  });

  await throwIfNotOk(response);

  return response.json();
};
