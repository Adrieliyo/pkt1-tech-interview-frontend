import type {
  BranchDto,
  BranchType,
  CreateBranchDto,
  UpdateBranchDto,
} from "../types/branch";
import type { PagedResult } from "../types/shipment";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

const API_BASE_URL = `${API_ROOT}/branches`;

export const DEFAULT_PAGE_SIZE = 5;

export { ApiError };

export const getBranches = async (
  onlyActive = true,
  type?: BranchType,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<BranchDto>> => {
  const params = new URLSearchParams();
  params.set("onlyActive", String(onlyActive));
  if (type) params.set("type", type);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  const items: BranchDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
};

export const getBranchById = async (id: number): Promise<BranchDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);
  return response.json();
};

export const createBranch = async (
  dto: CreateBranchDto,
): Promise<BranchDto> => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const updateBranch = async (
  id: number,
  dto: UpdateBranchDto,
): Promise<BranchDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const deactivateBranch = async (id: number): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await throwIfNotOk(response);
};
