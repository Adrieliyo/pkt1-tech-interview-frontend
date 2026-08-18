import type {
  ShipmentDto,
  CreateShipmentDto,
  ShipmentStatus,
  PagedResult,
} from "../types/shipment";
import { API_BASE_URL as API_ROOT, ApiError, throwIfNotOk } from "./apiClient";

const API_BASE_URL = `${API_ROOT}/shipment`;

export const DEFAULT_PAGE_SIZE = 5;

export { ApiError };

export const getShipments = async (
  status?: ShipmentStatus,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<PagedResult<ShipmentDto>> => {
  const params = new URLSearchParams();
  if (status !== undefined) params.set("status", String(status));
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  const items: ShipmentDto[] = await response.json();

  return {
    items,
    page: Number(response.headers.get("X-Page")) || page,
    pageSize: Number(response.headers.get("X-Page-Size")) || pageSize,
    totalCount: Number(response.headers.get("X-Total-Count")) || items.length,
  };
};

export const getShipmentByTrackingNumber = async (
  trackingNumber: string,
): Promise<ShipmentDto> => {
  const response = await fetch(`${API_BASE_URL}/${trackingNumber}`, {
    credentials: "include",
  });
  await throwIfNotOk(response);

  return response.json();
};

export const createShipment = async (
  data: CreateShipmentDto,
): Promise<ShipmentDto> => {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  await throwIfNotOk(response);

  return response.json();
};

export const updateShipmentStatus = async (
  trackingNumber: string,
  newStatus: ShipmentStatus,
): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/${trackingNumber}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newStatus),
  });

  await throwIfNotOk(response);
};
