import type {
  CreateEmployeeDto,
  EmployeeDto,
  EmployeeRole,
  UpdateEmployeeDto,
} from "../types/employee";
import type { PagedResult } from "../types/shipment";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

// EmployeeController is [Authorize(Roles = Roles.BranchManager)] at the class level (backend
// repo) — only BranchManager (and SuperAdmin, via the backend's role-check bypass) can call
// this. Callers must check canViewEmployees(role) before using this service and fall back to
// manual entry otherwise; a 403 here is expected for any other role, not a bug.
const API_BASE_URL = `${API_ROOT}/employees`;

export const DEFAULT_PAGE_SIZE = 5;

export { ApiError };

export const getEmployees = async (
  onlyActive = true,
  branchId?: number,
  role?: EmployeeRole,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<EmployeeDto>> => {
  const params = new URLSearchParams();
  params.set("onlyActive", String(onlyActive));
  if (branchId != null) params.set("branchId", String(branchId));
  if (role) params.set("role", role);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  const items: EmployeeDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
};

export const getEmployeeById = async (id: number): Promise<EmployeeDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);
  return response.json();
};

export const createEmployee = async (
  dto: CreateEmployeeDto,
): Promise<EmployeeDto> => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const updateEmployee = async (
  id: number,
  dto: UpdateEmployeeDto,
): Promise<EmployeeDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const deactivateEmployee = async (id: number): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await throwIfNotOk(response);
};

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
