import type { CreateVehicleDto, UpdateVehicleDto, VehicleDto } from "../types/vehicle";
import type { PagedResult } from "../types/shipment";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

const API_BASE_URL = `${API_ROOT}/vehicles`;

export const DEFAULT_PAGE_SIZE = 5;

export { ApiError };

export const getVehicles = async (
  onlyActive = true,
  branchId?: number,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<VehicleDto>> => {
  const params = new URLSearchParams();
  params.set("onlyActive", String(onlyActive));
  if (branchId != null) params.set("branchId", String(branchId));
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  const items: VehicleDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
};

export const getVehicleById = async (id: number): Promise<VehicleDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);
  return response.json();
};

export const createVehicle = async (
  dto: CreateVehicleDto,
): Promise<VehicleDto> => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const updateVehicle = async (
  id: number,
  dto: UpdateVehicleDto,
): Promise<VehicleDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const deactivateVehicle = async (id: number): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await throwIfNotOk(response);
};
