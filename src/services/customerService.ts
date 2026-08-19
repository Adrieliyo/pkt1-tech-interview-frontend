import type {
  CreateBusinessCustomerDto,
  CreateIndividualCustomerDto,
  CustomerDetailDto,
  CustomerType,
  UpdateCustomerDto,
} from "../types/customer";
import type { PagedResult } from "../types/shipment";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

const API_BASE_URL = `${API_ROOT}/customers`;

export const DEFAULT_PAGE_SIZE = 5;

export { ApiError };

export const getCustomers = async (
  onlyActive = true,
  type?: CustomerType,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<CustomerDetailDto>> => {
  const params = new URLSearchParams();
  params.set("onlyActive", String(onlyActive));
  if (type) params.set("type", type);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  const items: CustomerDetailDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
};

export const getCustomerById = async (id: number): Promise<CustomerDetailDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);
  return response.json();
};

export const createIndividualCustomer = async (
  dto: CreateIndividualCustomerDto,
): Promise<CustomerDetailDto> => {
  const response = await fetch(`${API_BASE_URL}/individual`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const createBusinessCustomer = async (
  dto: CreateBusinessCustomerDto,
): Promise<CustomerDetailDto> => {
  const response = await fetch(`${API_BASE_URL}/business`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const updateCustomer = async (
  id: number,
  dto: UpdateCustomerDto,
): Promise<CustomerDetailDto> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  await throwIfNotOk(response);
  return response.json();
};

export const deactivateCustomer = async (id: number): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await throwIfNotOk(response);
};
